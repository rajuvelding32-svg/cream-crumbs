import crypto from 'node:crypto';
import { getSupabaseAdmin } from '../config/supabase.js';
import { createNotification } from './activityLogService.js';
import { AppError } from '../utils/apiResponse.js';

export function roundMoney(val) {
  return Math.round((Number(val || 0) + Number.EPSILON) * 100) / 100;
}

export async function validateCouponForCustomer({ supabase, code, customerId, subtotal }) {
  const normalizedCode = String(code || '').trim().toUpperCase();
  if (!normalizedCode) {
    throw new AppError(400, 'INVALID_COUPON', 'Coupon code is required');
  }

  const { data: coupon, error } = await supabase
    .from('coupons')
    .select('*')
    .eq('code', normalizedCode)
    .maybeSingle();

  if (error || !coupon || !coupon.is_active) {
    throw new AppError(404, 'COUPON_NOT_FOUND', 'This coupon code is invalid or inactive');
  }

  const now = new Date();
  if (coupon.starts_at && new Date(coupon.starts_at) > now) {
    throw new AppError(400, 'COUPON_NOT_STARTED', 'This offer is not active yet');
  }
  if (coupon.ends_at && new Date(coupon.ends_at) < now) {
    throw new AppError(400, 'COUPON_EXPIRED', 'This coupon code has expired');
  }
  if (coupon.usage_limit !== null && coupon.times_used >= coupon.usage_limit) {
    throw new AppError(400, 'COUPON_LIMIT_REACHED', 'This coupon has reached its maximum usage limit');
  }
  if (Number(subtotal) < Number(coupon.min_order_amount || 0)) {
    throw new AppError(
      400,
      'COUPON_MIN_ORDER',
      `Minimum order amount of ₹${Number(coupon.min_order_amount).toFixed(2)} is required for ${coupon.code}`
    );
  }

  if (coupon.per_customer_limit !== null && customerId) {
    const { count } = await supabase
      .from('coupon_redemptions')
      .select('id', { count: 'exact', head: true })
      .eq('coupon_id', coupon.id)
      .eq('customer_id', customerId);
    if ((count || 0) >= coupon.per_customer_limit) {
      throw new AppError(400, 'COUPON_CUSTOMER_LIMIT', 'You have already used this coupon the maximum number of times');
    }
  }

  let discountAmount = 0;
  if (coupon.discount_type === 'percentage') {
    discountAmount = roundMoney((Number(subtotal) * Number(coupon.discount_value)) / 100);
    if (coupon.max_discount_amount !== null) {
      discountAmount = Math.min(discountAmount, Number(coupon.max_discount_amount));
    }
  } else {
    discountAmount = roundMoney(Math.min(Number(coupon.discount_value), Number(subtotal)));
  }

  return { coupon, discountAmount };
}

export async function calculateCheckoutSummary({
  supabase,
  items,
  fulfilment_method,
  coupon_code,
  customerId,
}) {
  const productIds = [...new Set(items.map((i) => i.product_id))];
  const variantIds = [...new Set(items.map((i) => i.variant_id).filter(Boolean))];
  const optionIds = [...new Set(items.flatMap((i) => i.selected_option_ids || []))];

  const [
    productsRes,
    variantsRes,
    optionsRes,
    inventoryRes,
    taxesRes,
    businessRes,
    deliveryRes,
    pickupRes,
  ] = await Promise.all([
    supabase.from('products').select('*').in('id', productIds),
    variantIds.length
      ? supabase.from('product_variants').select('*').in('id', variantIds)
      : Promise.resolve({ data: [] }),
    optionIds.length
      ? supabase.from('product_options').select('*, group:product_option_groups(name)').in('id', optionIds)
      : Promise.resolve({ data: [] }),
    supabase.from('inventory').select('*').in('product_id', productIds),
    supabase.from('tax_configurations').select('*').eq('is_active', true),
    supabase.from('business_settings').select('*').eq('singleton_key', 'default').maybeSingle(),
    supabase.from('delivery_settings').select('*').eq('singleton_key', 'default').maybeSingle(),
    supabase.from('pickup_settings').select('*').eq('singleton_key', 'default').maybeSingle(),
  ]);

  const productMap = new Map((productsRes.data || []).map((p) => [p.id, p]));
  const variantMap = new Map((variantsRes.data || []).map((v) => [v.id, v]));
  const optionMap = new Map((optionsRes.data || []).map((o) => [o.id, o]));
  const taxMap = new Map((taxesRes.data || []).map((t) => [t.id, t]));
  const defaultTax = (taxesRes.data || []).find((t) => t.is_default) || null;
  const business = businessRes.data || { bakery_name: 'Cream & Crumbs', currency_code: 'INR', currency_symbol: '₹', order_prefix: 'CC', invoice_prefix: 'CC-INV', accepting_orders: true };
  const deliverySettings = deliveryRes.data || { is_enabled: true, base_delivery_charge: 0, min_order_amount: 0 };
  const pickupSettings = pickupRes.data || { is_enabled: true };

  if (business.accepting_orders === false) {
    throw new AppError(400, 'STORE_CLOSED', 'The bakery is temporarily paused and not accepting new orders.');
  }
  if (fulfilment_method === 'home_delivery' && deliverySettings.is_enabled === false) {
    throw new AppError(400, 'DELIVERY_DISABLED', 'Home delivery is currently unavailable. Please choose Store Pickup.');
  }
  if (fulfilment_method === 'store_pickup' && pickupSettings.is_enabled === false) {
    throw new AppError(400, 'PICKUP_DISABLED', 'Store pickup is currently unavailable.');
  }

  const inventoryRows = inventoryRes.data || [];
  const findInventory = (productId, variantId) =>
    inventoryRows.find((r) => r.product_id === productId && r.variant_id === (variantId || null)) ||
    inventoryRows.find((r) => r.product_id === productId && r.variant_id === null) ||
    null;

  let subtotal = 0;
  const resolvedItems = [];

  for (const input of items) {
    const product = productMap.get(input.product_id);
    if (!product || product.is_archived || !product.is_active || !product.is_available) {
      throw new AppError(400, 'PRODUCT_UNAVAILABLE', `Product "${product?.name || input.product_id}" is currently unavailable.`);
    }

    let variant = null;
    if (input.variant_id) {
      variant = variantMap.get(input.variant_id);
      if (!variant || variant.product_id !== product.id || !variant.is_active) {
        throw new AppError(400, 'VARIANT_UNAVAILABLE', `Selected variant for "${product.name}" is unavailable.`);
      }
    }

    const inv = findInventory(product.id, variant?.id);
    if (inv && inv.track_inventory && !inv.allow_negative_stock && Number(inv.stock_quantity) < input.quantity) {
      throw new AppError(
        400,
        'INSUFFICIENT_STOCK',
        `Only ${inv.stock_quantity} ${inv.unit} left in stock for "${product.name}".`
      );
    }

    const selectedOptions = (input.selected_option_ids || [])
      .map((id) => optionMap.get(id))
      .filter((opt) => opt && opt.is_active);
    const optionsPrice = selectedOptions.reduce((sum, opt) => sum + Number(opt.price_adjustment || 0), 0);

    const baseOrVariantPrice = variant
      ? Number(variant.selling_price)
      : Number(product.discount_price ?? product.base_price);

    const unitPrice = roundMoney(Math.max(0, baseOrVariantPrice + optionsPrice));
    const lineSubtotal = roundMoney(unitPrice * input.quantity);
    subtotal = roundMoney(subtotal + lineSubtotal);

    const taxCfg = (product.tax_configuration_id && taxMap.get(product.tax_configuration_id)) || defaultTax;
    const optionSummary = selectedOptions.map((o) => `${o.group?.name ? `${o.group.name}: ` : ''}${o.label}`);
    if (input.custom_message) {
      optionSummary.push(`Message: "${input.custom_message}"`);
    }

    resolvedItems.push({
      product,
      variant,
      inventory: inv,
      taxCfg,
      quantity: input.quantity,
      unit_price: unitPrice,
      line_subtotal: lineSubtotal,
      variant_label_snapshot: [variant?.variant_name, ...optionSummary].filter(Boolean).join(' | ') || null,
      sku_snapshot: variant?.sku || product.sku || null,
    });
  }

  let appliedCoupon = null;
  let discountAmount = 0;
  if (coupon_code && String(coupon_code).trim()) {
    const validated = await validateCouponForCustomer({
      supabase,
      code: coupon_code,
      customerId,
      subtotal,
    });
    appliedCoupon = validated.coupon;
    discountAmount = validated.discountAmount;
  }

  if (
    fulfilment_method === 'home_delivery' &&
    subtotal < Number(deliverySettings.min_order_amount || 0)
  ) {
    throw new AppError(
      400,
      'MIN_ORDER_NOT_MET',
      `Minimum order amount for home delivery is ₹${Number(deliverySettings.min_order_amount).toFixed(2)}.`
    );
  }

  let deliveryCharge = 0;
  if (fulfilment_method === 'home_delivery') {
    const freeAbove = deliverySettings.free_delivery_above;
    if (freeAbove !== null && freeAbove !== undefined && subtotal >= Number(freeAbove)) {
      deliveryCharge = 0;
    } else {
      deliveryCharge = roundMoney(deliverySettings.base_delivery_charge || 0);
    }
  }

  // Distribute coupon discount proportionally across line items to compute exact GST
  let cgstTotal = 0;
  let sgstTotal = 0;
  let igstTotal = 0;
  let taxTotal = 0;
  let exclusiveTaxAddition = 0;

  const finalizedItems = resolvedItems.map((item) => {
    const shareRatio = subtotal > 0 ? item.line_subtotal / subtotal : 0;
    const itemDiscount = roundMoney(discountAmount * shareRatio);
    const postDiscountAmount = roundMoney(Math.max(0, item.line_subtotal - itemDiscount));

    const cgstRate = Number(item.taxCfg?.cgst_rate || 0);
    const sgstRate = Number(item.taxCfg?.sgst_rate || 0);
    const igstRate = Number(item.taxCfg?.igst_rate || 0);
    const combinedRate = roundMoney(cgstRate + sgstRate + igstRate);
    const taxMode = item.taxCfg?.tax_mode || 'exclusive';

    let taxableValue = postDiscountAmount;
    let cgstAmt = 0;
    let sgstAmt = 0;
    let igstAmt = 0;
    let itemTaxAmt = 0;
    let lineTotal = postDiscountAmount;

    if (combinedRate > 0) {
      if (taxMode === 'inclusive') {
        taxableValue = roundMoney((postDiscountAmount * 100) / (100 + combinedRate));
        itemTaxAmt = roundMoney(postDiscountAmount - taxableValue);
        lineTotal = postDiscountAmount;
      } else {
        cgstAmt = roundMoney((taxableValue * cgstRate) / 100);
        sgstAmt = roundMoney((taxableValue * sgstRate) / 100);
        igstAmt = roundMoney((taxableValue * igstRate) / 100);
        itemTaxAmt = roundMoney(cgstAmt + sgstAmt + igstAmt);
        lineTotal = roundMoney(taxableValue + itemTaxAmt);
        exclusiveTaxAddition = roundMoney(exclusiveTaxAddition + itemTaxAmt);
      }
      if (taxMode === 'inclusive' && combinedRate > 0) {
        cgstAmt = roundMoney((itemTaxAmt * cgstRate) / combinedRate);
        sgstAmt = roundMoney((itemTaxAmt * sgstRate) / combinedRate);
        igstAmt = roundMoney(itemTaxAmt - cgstAmt - sgstAmt);
      }
    }

    cgstTotal = roundMoney(cgstTotal + cgstAmt);
    sgstTotal = roundMoney(sgstTotal + sgstAmt);
    igstTotal = roundMoney(igstTotal + igstAmt);
    taxTotal = roundMoney(taxTotal + itemTaxAmt);

    return {
      ...item,
      discount_amount: itemDiscount,
      taxable_value: taxableValue,
      tax_rate_snapshot: combinedRate,
      cgst_rate: cgstRate,
      cgst_amount: cgstAmt,
      sgst_rate: sgstRate,
      sgst_amount: sgstAmt,
      igst_rate: igstRate,
      igst_amount: igstAmt,
      tax_amount: itemTaxAmt,
      line_total: lineTotal,
    };
  });

  const grandTotal = roundMoney(subtotal - discountAmount + deliveryCharge + exclusiveTaxAddition);

  return {
    business,
    deliverySettings,
    pickupSettings,
    defaultTax,
    appliedCoupon,
    items: finalizedItems,
    totals: {
      currency_code: business.currency_code || 'INR',
      currency_symbol: business.currency_symbol || '₹',
      subtotal,
      discount_amount: discountAmount,
      delivery_charge: deliveryCharge,
      cgst_amount: cgstTotal,
      sgst_amount: sgstTotal,
      igst_amount: igstTotal,
      tax_total: taxTotal,
      grand_total: grandTotal,
    },
  };
}

export async function createAtomicCustomerOrder({ user, payload }) {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    throw new AppError(503, 'SUPABASE_NOT_CONFIGURED', 'Database not configured');
  }

  // Idempotency guard against accidental double submissions
  if (payload.idempotency_key) {
    const { data: existingOrder } = await supabase
      .from('orders')
      .select('*')
      .eq('idempotency_key', payload.idempotency_key)
      .eq('customer_id', user.id)
      .maybeSingle();
    if (existingOrder) {
      return { order: existingOrder, duplicate: true };
    }
  }

  // Resolve delivery address snapshot if home delivery
  let deliveryAddressSnapshot = null;
  if (payload.fulfilment_method === 'home_delivery') {
    if (payload.address_id) {
      const { data: addr } = await supabase
        .from('customer_addresses')
        .select('*')
        .eq('id', payload.address_id)
        .eq('customer_id', user.id)
        .single();
      if (!addr) throw new AppError(400, 'INVALID_ADDRESS', 'Selected delivery address was not found');
      deliveryAddressSnapshot = addr;
    } else if (payload.delivery_address) {
      deliveryAddressSnapshot = payload.delivery_address;
    } else {
      throw new AppError(400, 'MISSING_ADDRESS', 'Delivery address is required for home delivery');
    }
  }

  const summary = await calculateCheckoutSummary({
    supabase,
    items: payload.items,
    fulfilment_method: payload.fulfilment_method,
    coupon_code: payload.coupon_code,
    customerId: user.id,
  });

  // Deduct tracked stock atomically first, tracking changes for rollback if anything fails
  const deductedStock = [];
  try {
    for (const item of summary.items) {
      if (item.inventory && item.inventory.track_inventory) {
        const { error: stockErr } = await supabase.rpc('adjust_inventory_stock', {
          p_inventory_id: item.inventory.id,
          p_quantity_change: -item.quantity,
          p_movement_type: 'sale',
          p_reason: 'Customer order placement',
          p_acted_by: user.id,
        });
        if (stockErr) {
          throw new AppError(400, 'INSUFFICIENT_STOCK', stockErr.message);
        }
        deductedStock.push({ inventoryId: item.inventory.id, quantity: item.quantity });
      }
    }

    const prefix = summary.business.order_prefix || 'CC';
    const invPrefix = summary.business.invoice_prefix || 'CC-INV';
    const stamp = new Date().toISOString().slice(2, 10).replace(/-/g, '');
    const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const orderNumber = `${prefix}-${stamp}-${suffix}`;
    const invoiceNumber = `${invPrefix}-${stamp}-${suffix}`;

    const pickupSnapshot =
      payload.fulfilment_method === 'store_pickup'
        ? {
            pickup_address: summary.pickupSettings.pickup_address || summary.business.address_line || null,
            collection_instructions: summary.pickupSettings.collection_instructions || null,
          }
        : null;

    const { data: order, error: orderErr } = await supabase
      .from('orders')
      .insert({
        order_number: orderNumber,
        customer_id: user.id,
        customer_name_snapshot: payload.customer_name,
        customer_email_snapshot: user.email,
        customer_phone_snapshot: payload.customer_phone,
        order_type: 'ready_made',
        fulfilment_method: payload.fulfilment_method,
        order_status: 'pending',
        payment_status: 'pending',
        currency: summary.totals.currency_code,
        subtotal: summary.totals.subtotal,
        discount_amount: summary.totals.discount_amount,
        coupon_code_snapshot: summary.appliedCoupon?.code || null,
        delivery_charge: summary.totals.delivery_charge,
        tax_total: summary.totals.tax_total,
        grand_total: summary.totals.grand_total,
        delivery_address_snapshot: deliveryAddressSnapshot,
        pickup_details_snapshot: pickupSnapshot,
        scheduled_date: payload.scheduled_date,
        scheduled_time_slot: payload.scheduled_time_slot || null,
        customer_notes: payload.customer_notes || null,
        idempotency_key: payload.idempotency_key || null,
      })
      .select('*')
      .single();

    if (orderErr) throw new AppError(400, 'ORDER_CREATE_FAILED', orderErr.message);

    const { data: insertedItems, error: itemsErr } = await supabase
      .from('order_items')
      .insert(
        summary.items.map((item) => ({
          order_id: order.id,
          product_id: item.product.id,
          variant_id: item.variant?.id || null,
          product_name_snapshot: item.product.name,
          sku_snapshot: item.sku_snapshot,
          variant_label_snapshot: item.variant_label_snapshot,
          quantity: item.quantity,
          unit_price: item.unit_price,
          discount_amount: item.discount_amount,
          tax_rate_snapshot: item.tax_rate_snapshot,
          tax_amount: item.tax_amount,
          line_total: item.line_total,
        }))
      )
      .select('*');

    if (itemsErr) throw new AppError(400, 'ORDER_ITEMS_FAILED', itemsErr.message);

    // Create immutable GST invoice snapshot for the order
    const { data: invoice, error: invErr } = await supabase
      .from('invoices')
      .insert({
        invoice_number: invoiceNumber,
        order_id: order.id,
        business_name_snapshot:
          summary.defaultTax?.legal_business_name || summary.business.bakery_name || 'Cream & Crumbs',
        business_gstin_snapshot: summary.defaultTax?.gstin || null,
        business_address_snapshot: [
          summary.business.address_line,
          summary.business.city,
          summary.business.state,
          summary.business.postal_code,
        ]
          .filter(Boolean)
          .join(', ') || null,
        business_state_snapshot: summary.defaultTax?.business_state || summary.business.state || null,
        customer_name_snapshot: payload.customer_name,
        customer_billing_address_snapshot: deliveryAddressSnapshot,
        tax_mode_snapshot: summary.defaultTax?.tax_mode || 'exclusive',
        subtotal: summary.totals.subtotal,
        discount_total: summary.totals.discount_amount,
        delivery_charge: summary.totals.delivery_charge,
        cgst_amount: summary.totals.cgst_amount,
        sgst_amount: summary.totals.sgst_amount,
        igst_amount: summary.totals.igst_amount,
        tax_total: summary.totals.tax_total,
        grand_total: summary.totals.grand_total,
      })
      .select('*')
      .single();

    if (!invErr && invoice) {
      await supabase.from('invoice_items').insert(
        summary.items.map((item, idx) => ({
          invoice_id: invoice.id,
          order_item_id: insertedItems[idx]?.id || null,
          description_snapshot: `${item.product.name}${item.variant_label_snapshot ? ` (${item.variant_label_snapshot})` : ''}`,
          hsn_sac_snapshot: item.taxCfg?.hsn_sac_code || null,
          quantity: item.quantity,
          unit_price: item.unit_price,
          discount_amount: item.discount_amount,
          taxable_value: item.taxable_value,
          cgst_rate: item.cgst_rate,
          cgst_amount: item.cgst_amount,
          sgst_rate: item.sgst_rate,
          sgst_amount: item.sgst_amount,
          igst_rate: item.igst_rate,
          igst_amount: item.igst_amount,
          line_total: item.line_total,
        }))
      );
    }

    if (summary.appliedCoupon) {
      await supabase.from('coupon_redemptions').insert({
        coupon_id: summary.appliedCoupon.id,
        order_id: order.id,
        customer_id: user.id,
        discount_applied: summary.totals.discount_amount,
      });
      await supabase
        .from('coupons')
        .update({ times_used: Number(summary.appliedCoupon.times_used || 0) + 1 })
        .eq('id', summary.appliedCoupon.id);
    }

    // Clear persistent cart for customer after successful order
    await supabase.from('cart_items').delete().eq('customer_id', user.id);

    await createNotification({
      type: 'new_order',
      title: `New Order ${order.order_number}`,
      message: `${payload.customer_name} placed an order for ${summary.totals.currency_symbol}${summary.totals.grand_total.toFixed(2)}.`,
      entityType: 'order',
      entityId: order.id,
    });

    return { order, duplicate: false };
  } catch (err) {
    // Compensating stock rollback if order creation failed mid-flight
    for (const d of deductedStock) {
      await supabase.rpc('adjust_inventory_stock', {
        p_inventory_id: d.inventoryId,
        p_quantity_change: d.quantity,
        p_movement_type: 'return',
        p_reason: 'Rollback after failed checkout',
        p_acted_by: user.id,
      });
    }
    throw err;
  }
}
