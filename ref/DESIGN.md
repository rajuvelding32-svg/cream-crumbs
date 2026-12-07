# DESIGN.md --- Premium Artisan Cake E-Commerce Website

> **Document purpose:** Primary visual and UX specification for
> designing an original cake and dessert e-commerce website inspired by
> the uploaded "The Cake Haven" reference screenshot.\
> **Design direction:** Warm editorial bakery storefront --- premium,
> welcoming, handcrafted, image-led, and easy to shop.\
> **Reference asset:** Uploaded screenshot, 736 × 1104 px.\
> **Important:** The reference brand name, copy, product names, prices,
> testimonials, and exact composition are examples only. Create a
> distinct brand identity and original content for the project.

------------------------------------------------------------------------

## 0. Evidence, estimates, and interpretation

This document separates what can be seen in the supplied screenshot from
design values inferred for implementation.

### 0.1 Directly visible in the screenshot

-   A warm, light neutral page with a dark chocolate-brown footer.
-   A compact top navigation containing a bakery logo/wordmark, text
    links, search, account, and cart icons.
-   A large split hero: text and calls to action on the left; a large
    chocolate cake lifestyle photograph on the right.
-   A small uppercase eyebrow above a large serif headline, supporting
    paragraph, and two pill-shaped buttons.
-   Three small value propositions below the hero copy, each with a
    simple line icon.
-   A category section with six image-led category tiles.
-   A best-seller section with five product cards in one row.
-   A two-column brand-story section with a lifestyle image on the left
    and text plus benefit points on the right.
-   A testimonial section with three compact review cards.
-   A deep brown footer with brand mark, navigation, newsletter field,
    social icons, legal links, and decorative botanical line art.
-   Restrained borders, soft card backgrounds, small labels, generous
    whitespace, and natural food photography.

### 0.2 Estimated values --- not measured facts

The screenshot is a flattened image, not a design file. The following
are practical starting estimates, not exact source measurements:

-   Main page background: warm ivory around `#F7F1E9`.
-   Secondary surface: pale warm beige around `#F1E8DE`.
-   Primary text: deep cocoa around `#34251D`.
-   Primary action: medium chocolate around `#75472F`.
-   Footer: dark cocoa around `#4A2B1D`.
-   Accent: muted caramel/gold around `#B58A56`.
-   Desktop content width: approximately 1180--1320 CSS px.
-   Header height: approximately 72--84 CSS px.
-   Main content side padding: approximately 40--64 CSS px on wide
    desktop.
-   Card radius: approximately 6--12 px.
-   Button radius: pill-shaped, approximately 999 px.
-   Product/category image ratio: approximately 4:3 or 3:2, depending on
    the crop.
-   Typical section vertical spacing: approximately 48--80 px on
    desktop.

These values should be tuned against the actual brand assets and content
once available.

### 0.3 Inferred behavior --- not verifiable from a static screenshot

The screenshot does not show interaction states, responsive breakpoints,
keyboard behavior, or motion. The following are recommendations, not
observed facts:

-   Navigation links change style on hover/focus and indicate the active
    page.
-   Product cards subtly lift or image-zoom on hover.
-   Cart icon opens a cart drawer or navigates to the cart.
-   Search opens a search field or search overlay.
-   Category tiles navigate to filtered category pages.
-   Buttons have pressed, hover, focus, and disabled states.
-   Sections may use subtle entrance transitions on scroll.
-   Mobile navigation collapses into a menu button.
-   Product rows become horizontally scrollable or stacked on narrow
    screens.

------------------------------------------------------------------------

# 1. Design philosophy and visual direction

## 1.1 Design concept

Create a **premium artisan bakery storefront** that feels like entering
a thoughtfully curated neighbourhood patisserie. The website should
communicate warmth, craftsmanship, quality ingredients, celebration, and
trust.

The visual language should be:

-   **Warm:** ivory, cream, cocoa, and caramel tones rather than stark
    white and pure black.
-   **Editorial:** confident serif headlines, considered image
    composition, and clear visual storytelling.
-   **Product-led:** cakes and desserts are the main visual attraction;
    photography should carry much of the emotional appeal.
-   **Handcrafted:** subtle organic details, delicate line icons,
    natural textures, and human brand storytelling.
-   **Commerce-ready:** prices, category navigation, product options,
    availability, delivery/pickup details, and clear purchase actions
    must remain easy to find.
-   **Calm rather than crowded:** use whitespace and a limited color
    palette to create a premium impression.

## 1.2 Originality rules

Use the screenshot as a reference for mood, hierarchy, and broad page
rhythm---not as a template to duplicate pixel-for-pixel.

Do: - Create an original bakery name, logo, brand voice, and photography
library. - Recompose the hero around the actual product range and brand
story. - Use original section titles and product descriptions. - Adapt
the page order to the business's real customer journey. - Improve
accessibility, mobile usability, and ordering clarity.

Do not: - Reuse "The Cake Haven" name or logo. - Reproduce the exact
headline, testimonial text, product names, or prices. - Copy decorative
artwork or exact image compositions. - Assume the reference includes
functionality that is not visible.

## 1.3 Brand personality

  -----------------------------------------------------------------------
  Attribute                           Direction
  ----------------------------------- -----------------------------------
  Personality                         Warm, crafted, thoughtful,
                                      celebratory

  Premium level                       Accessible premium, not overly
                                      formal

  Voice                               Friendly, concise, sensory,
                                      reassuring

  Visual energy                       Calm with appetizing moments of
                                      richness

  Customer feeling                    "This is carefully made,
                                      trustworthy, and worth celebrating
                                      with."
  -----------------------------------------------------------------------

------------------------------------------------------------------------

# 2. Color system

All values below are **estimated design recommendations** derived from
the visible warm bakery aesthetic. They are not extracted source values.

## 2.1 Core palette

  ------------------------------------------------------------------------
  Token                    HEX                     Usage
  ------------------------ ----------------------- -----------------------
  `color-page`             `#F7F2EB`               Main page background

  `color-surface`          `#F1E8DE`               Category tiles, product
                                                   card surfaces, soft
                                                   panels

  `color-surface-raised`   `#FBF8F3`               Review cards, inputs,
                                                   elevated content

  `color-text`             `#35271F`               Main headings and body
                                                   text

  `color-text-muted`       `#76675D`               Supporting copy,
                                                   metadata

  `color-primary`          `#754A32`               Primary buttons and
                                                   important links

  `color-primary-hover`    `#5F3927`               Hover/pressed primary
                                                   action

  `color-footer`           `#4A2C1F`               Footer and occasional
                                                   dark feature panels

  `color-footer-text`      `#F8F0E6`               Text on dark footer

  `color-accent`           `#B58B58`               Ratings, small
                                                   highlights, decorative
                                                   details

  `color-border`           `#E2D7CA`               Dividers, card
                                                   outlines, input borders

  `color-success`          `#52765A`               Order success and
                                                   availability states

  `color-error`            `#A84436`               Errors and unavailable
                                                   states

  `color-focus`            `#93653E`               Visible keyboard focus
                                                   indicator
  ------------------------------------------------------------------------

## 2.2 Color usage rules

-   Use the page ivory as the default canvas; avoid large areas of pure
    white.
-   Use cocoa text for strong contrast and a softer muted brown for
    secondary information.
-   Reserve chocolate brown for primary actions and important navigation
    states.
-   Use caramel/gold sparingly for star ratings, small ornaments, and
    subtle emphasis.
-   Keep product photography naturally colored. Do not apply a strong
    global sepia filter.
-   Use the dark footer as a clear visual ending to the page.
-   Never use the accent color as the only indicator of meaning; pair it
    with text or an icon.

## 2.3 Contrast and accessibility

The warm palette must still be readable. Check text/background contrast
against WCAG 2.2 AA targets: - Normal text: at least 4.5:1. - Large
text: at least 3:1. - UI boundaries and meaningful icons: at least 3:1
where required.

If muted brown text fails contrast on ivory, darken it rather than
reducing font size or relying on opacity.

------------------------------------------------------------------------

# 3. Typography system

## 3.1 Typeface direction

Use a refined serif for display headings and a highly legible sans-serif
for interface and body copy.

Recommended pairing: - **Display/headings:** `Cormorant Garamond` or
`DM Serif Display`. - **Body/UI:** `DM Sans` or `Inter`.

Preferred starting combination: **Cormorant Garamond + DM Sans**. It
creates an editorial bakery mood while keeping navigation, product
information, and forms readable.

Use no more than two type families, excluding a possible logo wordmark
asset.

## 3.2 Type scale

The following sizes are **estimated starting values** for desktop.

  Role               Font              Desktop size     Weight   Line height
  ------------------ --------------- -------------- ---------- -------------
  Hero headline      Display serif        52--64 px   500--600    0.98--1.08
  Section heading    Display serif        34--42 px   500--600    1.05--1.15
  Story heading      Display serif        32--38 px   500--600    1.05--1.15
  Product name       Sans-serif           14--16 px        600           1.3
  Body copy          Sans-serif           14--16 px        400     1.5--1.65
  Navigation         Sans-serif           13--14 px        500           1.2
  Eyebrow/overline   Sans-serif            9--11 px        600           1.4
  Price              Sans-serif           14--16 px        600           1.2
  Caption/meta       Sans-serif           11--12 px   400--500           1.4

Mobile type should scale down fluidly: - Hero heading: approximately
38--46 px. - Section headings: approximately 28--34 px. - Body: 14--16
px. - Do not reduce essential product or form text below 12--13 px.

## 3.3 Typographic treatment

-   Display headings use sentence case, not all caps.
-   Eyebrows are small uppercase labels with moderate letter spacing.
-   Body copy should use short line lengths (roughly 45--70 characters).
-   Use a restrained italic serif accent only for occasional brand-story
    emphasis.
-   Product names and prices should be easy to scan.
-   Avoid excessive bold text; hierarchy should come from size, weight,
    and spacing.

------------------------------------------------------------------------

# 4. Spacing, grid, and layout system

All dimensions in this section are **estimated implementation tokens**.

## 4.1 Spacing scale

Use a consistent 4 px base rhythm.

  Token          Value Typical use
  ------------ ------- ---------------------------------
  `space-1`       4 px Tiny icon/text gap
  `space-2`       8 px Compact control spacing
  `space-3`      12 px Label and content gap
  `space-4`      16 px Standard component padding
  `space-5`      20 px Card inner spacing
  `space-6`      24 px Small layout gaps
  `space-8`      32 px Content grouping
  `space-10`     40 px Section sub-spacing
  `space-12`     48 px Section spacing
  `space-16`     64 px Large section spacing
  `space-20`     80 px Major desktop section spacing
  `space-24`     96 px Hero/large editorial separation

## 4.2 Content width and page gutters

-   Maximum content width: estimated 1240 px; allow up to 1320 px for
    wide product grids.
-   Wide desktop gutters: 48--64 px.
-   Standard desktop gutters: 32--48 px.
-   Tablet gutters: 24--32 px.
-   Mobile gutters: 16--20 px.
-   Center primary content within a consistent page container.
-   Hero photography may extend to the viewport edge while text aligns
    with the main container.

## 4.3 Grid

-   Category row: six columns on wide desktop where card labels remain
    legible.
-   Product row: five columns on wide desktop, matching the reference
    rhythm.
-   Prefer four columns if product cards need more descriptive content.
-   Tablet: two or three columns depending on available width.
-   Mobile: two columns for category/product grids when card content
    remains readable; otherwise one column for featured products.
-   Use consistent gaps: estimated 16--24 px desktop, 12--16 px mobile.

------------------------------------------------------------------------

# 5. Page structure and section layouts

The homepage should follow a clear customer journey: understand the
bakery, discover a category, browse popular products, learn why the
brand is trustworthy, then order or contact the bakery.

## 5.1 Header

A slim, warm header with: - Brand logo/wordmark at left. - Primary
navigation centered or positioned between brand and utilities. - Search,
account (if customer accounts exist), and cart at right. - Thin bottom
divider or subtle tonal separation if needed.

Recommended navigation for a cake store: - Home - Shop - About -
Gallery - Journal / Blog - Contact

If the business supports custom orders, add a visible "Custom Cakes"
link or make it a prominent category.

## 5.2 Hero section

Desktop composition: - Two-column split, approximately 42--48% text and
52--58% image. - Text vertically centered with generous breathing
room. - Small uppercase eyebrow. - Large two-line serif headline. -
Short supporting paragraph. - Primary CTA: "Shop Cakes" or "Order
Now". - Secondary CTA: "View Menu" or "Explore Flavours". - Three
concise trust/value points beneath the CTAs, each with a simple line
icon.

Hero image: - Use one compelling signature cake photograph. - Show the
whole cake and enough context to communicate scale and craft. - Keep
text away from busy image areas. - Optional hand-drawn note or small
decorative mark may be used, but it must not compete with the product or
CTA.

Recommended content hierarchy: 1. Category/brand eyebrow. 2. Emotional
headline. 3. Clear product promise. 4. Primary purchase action. 5.
Secondary exploration action. 6. Trust/value propositions.

## 5.3 Shop by category

-   Section eyebrow such as "Find something special".
-   Serif section heading.
-   Optional "View all" link aligned opposite the heading.
-   Image-first category tiles with a short category label and subtle
    directional arrow.
-   Suggested categories: Birthday Cakes, Wedding Cakes, Celebration
    Cakes, Cupcakes, Custom Cakes, Dessert Boxes.
-   Keep image crop and tile height consistent.
-   Category tiles should be large enough to tap on touch devices.

## 5.4 Best sellers / popular products

-   Eyebrow and section title.
-   "View all products" link.
-   Product grid with image, product name, short descriptor, price, and
    quick-add/cart action.
-   Add badges only when meaningful: "Bestseller", "New", "Seasonal",
    "Eggless", or "Limited".
-   Product cards should not become text-heavy.
-   Show dietary or availability information on the product page, not as
    a clutter of tiny labels on every card.

## 5.5 Brand story

Use an editorial two-column section: - Lifestyle image on one side. -
Text content on the other. - A heading about craft, ingredients, or the
bakery's story. - Short paragraph (2--4 lines on desktop). - "Our Story"
CTA. - A compact list of 2--3 proof points, such as fresh ingredients,
made to order, and thoughtful design.

On mobile, stack image first, then story text and proof points.

## 5.6 Testimonials

-   Eyebrow and concise heading.
-   Three review cards on desktop.
-   Each card may include a small customer avatar (only with
    permission), star rating, short quote, and first name/initial plus
    location if appropriate.
-   Keep quotes short and authentic.
-   Do not fabricate reviews, names, ratings, or locations. Use real
    customer-approved content or clearly marked sample content during
    prototyping.

## 5.7 Footer

Use a deep cocoa background: - Brand mark and short brand statement. -
Navigation links. - Newsletter signup with clear consent wording. -
Social links only for active channels. - Privacy, terms, refund,
shipping, and allergen-policy links as applicable. - Copyright notice. -
Delicate botanical or bakery-inspired line-art decoration at low
contrast.

Keep the footer readable and functional; decorative flourishes must not
overlap content.

## 5.8 Essential supporting commerce pages

The reference screenshot shows a homepage only. For a complete
e-commerce experience, also define these pages consistently:

-   **Shop/category page:** filters, sorting, category description,
    product grid, pagination or "Load more".
-   **Product detail page:** gallery, product title, price,
    flavour/size/servings options, dietary/allergen information,
    delivery/pickup date, quantity, add-to-cart, and related products.
-   **Cart:** line items, quantity controls, subtotal, delivery/pickup
    estimate, and checkout CTA.
-   **Checkout:** clear steps, contact details, delivery/pickup, order
    notes, payment, and order summary.
-   **Order confirmation:** order number, summary, next steps, and
    contact details.
-   **About page:** bakery story, process, ingredients, team, and
    values.
-   **Gallery:** curated cake and event photography.
-   **Contact/custom order page:** enquiry form, required event details,
    date, servings, design references, and response expectations.
-   **Policies:** delivery, cancellation/refund, privacy, terms, and
    allergen information.

For perishable goods, ordering dates, lead times, delivery zones, pickup
windows, and custom-order cutoffs are core UX---not optional fine print.

------------------------------------------------------------------------

# 6. Header, navigation, and menus

## 6.1 Desktop header specification

Estimated height: 72--84 px.

-   Logo/wordmark: approximately 130--180 px wide depending on the logo.
-   Navigation links: evenly spaced, compact, and centered vertically.
-   Utility icons: search, account, cart.
-   Cart may show a small count badge.
-   Active page: thin underline or darker text.
-   Header background: same ivory as page or a slightly lighter warm
    surface.
-   Avoid heavy drop shadows; use a subtle bottom border if separation
    is needed.

## 6.2 Navigation behavior

Recommended: - Shop opens a simple mega-menu or category dropdown only
if the catalogue is large enough. - Search provides suggestions for
products and categories. - Account icon opens sign-in/account area only
if accounts are supported. - Cart icon opens a side drawer on desktop or
navigates to the cart page. - All menu items must be keyboard
accessible. - Do not hide essential categories behind hover-only
interactions.

## 6.3 Mobile navigation

-   Logo at left; menu and cart controls at right.
-   Menu opens a full-height drawer or clear dropdown panel.
-   Use large tap targets (minimum 44 × 44 CSS px).
-   Include all important links, not only a subset.
-   Search should remain easy to find.
-   Keep cart access visible.

------------------------------------------------------------------------

# 7. Product cards and product display system

## 7.1 Card structure

Each product card should contain: 1. Product image. 2. Optional status
badge. 3. Product name. 4. Short flavour/description line. 5. Price. 6.
Optional quick-add button.

The card should feel like a neat product label, not a boxed dashboard
tile.

## 7.2 Image treatment

-   Use consistent aspect ratios within each grid.
-   Recommended product-card ratio: 4:3 landscape or 1:1 square; choose
    one primary ratio and maintain it.
-   Use `object-fit: cover` behavior conceptually, with carefully
    selected focal positions.
-   Keep cake edges, toppings, and decorations inside the crop.
-   Prefer soft natural light and neutral props.
-   Avoid mixed photography styles across the same product grid.

## 7.3 Card styling

Estimated: - Background: `#F1E8DE` or `#FBF8F3`. - Border: 1 px
`#E2D7CA`, optional. - Radius: 8--12 px. - Inner padding: 10--14 px. -
Image radius: 6--8 px. - Shadow: none at rest or extremely subtle. -
Hover: image scales slightly (about 1.02--1.04) and card lifts by 2--3
px.

## 7.4 Cake-specific product UX

Cake purchases often require choices. Product detail pages should make
these choices explicit: - Size or serving count. - Flavour. -
Sponge/filling options, if available. - Eggless/vegan/gluten-free
options only when genuinely offered. - Personalised message. - Custom
decoration or reference upload, if supported. - Required delivery/pickup
date and time slot. - Allergen notice and cross-contamination
information. - Preparation lead time. - Storage instructions where
relevant.

Do not force complex choices into the product card. Use a clear product
detail flow.

------------------------------------------------------------------------

# 8. Buttons, badges, icons, and UI components

## 8.1 Buttons

### Primary

-   Fill: `#754A32`.
-   Text: warm white.
-   Pill radius: 999 px.
-   Height: estimated 42--48 px.
-   Horizontal padding: 20--26 px.
-   Weight: 500--600.
-   Use for main conversion actions such as "Shop Cakes", "Add to Cart",
    and "Continue to Checkout".

### Secondary

-   Transparent or page-colored fill.
-   1 px border in muted cocoa.
-   Cocoa text.
-   Same height and radius as primary.
-   Use for "View Menu", "Our Story", and secondary navigation actions.

### Text link

-   No filled background.
-   Underline or directional arrow on hover/focus.
-   Use for "View all" and low-emphasis navigation.

States required: - Default. - Hover. - Active/pressed. - Keyboard
focus. - Disabled. - Loading, where an action takes time.

Never communicate a disabled or unavailable state using color alone.

## 8.2 Badges

Use small, readable labels: - Bestseller. - New. - Seasonal. -
Limited. - Eggless (only when accurate).

Keep badges visually quiet: warm beige, cocoa text, small radius, and
adequate contrast. Avoid stacking multiple badges.

## 8.3 Icons

-   Use a consistent outline icon family.
-   Prefer delicate 1.5--2 px strokes.
-   Common icons: search, account, cart, arrow, heart, leaf, gift, cake,
    location, calendar, phone, and social platforms.
-   Decorative icons may be thin; functional icons must remain
    recognizable at small sizes.
-   Provide accessible names for icon-only controls.
-   Do not mix filled, outlined, and hand-drawn icon styles without a
    deliberate system.

## 8.4 Inputs and forms

-   Warm off-white surface.
-   Clear label above the field.
-   Border in `#D8CABB` or equivalent.
-   Radius: approximately 6--10 px.
-   Minimum height: 44--48 px.
-   Clear focus ring.
-   Helpful validation messages near the field.
-   Avoid placeholder-only labels.

------------------------------------------------------------------------

# 9. Backgrounds, gradients, shadows, glass, and depth

## 9.1 Backgrounds

The visual reference relies on flat warm neutrals and photography rather
than complex effects.

Recommended: - Main page: `#F7F2EB`. - Cards/panels: `#F1E8DE`. - Raised
forms/reviews: `#FBF8F3`. - Footer: `#4A2C1F`.

## 9.2 Gradients

Gradients are not a defining visible feature in the screenshot. Use them
only when they support readability or a specific promotional moment.

Optional subtle hero image overlay: transparent warm ivory fading toward
the text edge. Do not place a strong gradient over the cake itself.

## 9.3 Shadows and depth

-   Use subtle shadows only for drawers, dropdowns, and floating
    overlays.
-   Product cards should rely more on whitespace and tonal contrast than
    heavy shadows.
-   Suggested soft shadow: low-opacity cocoa with a broad blur; treat
    all numeric shadow values as implementation estimates.
-   Avoid neon glow, strong drop shadows, and high-contrast elevation.

## 9.4 Glassmorphism

Glassmorphism is **not recommended as a core style**. It conflicts with
the tactile, warm, editorial bakery aesthetic. If used at all, restrict
it to a small floating utility panel and ensure text contrast remains
strong.

------------------------------------------------------------------------

# 10. Animation and interaction specifications

The screenshot is static, so these are recommended inferred
behaviors---not observed source interactions.

## 10.1 Motion principles

-   Motion should feel gentle, warm, and intentional.
-   Prioritize feedback and clarity over decoration.
-   Avoid parallax-heavy movement, constant animation, or auto-playing
    carousels.
-   Respect reduced-motion preferences.
-   Keep important content visible even when animation is disabled.

## 10.2 Suggested motion

  -----------------------------------------------------------------------
  Element                 Interaction             Suggested behavior
  ----------------------- ----------------------- -----------------------
  Navigation link         Hover/focus             Color darkens;
                                                  underline appears
                                                  smoothly

  Primary button          Hover                   Slightly darker fill;
                                                  subtle 1--2 px lift

  Category tile           Hover                   Image zoom around 1.03;
                                                  arrow shifts slightly

  Product card            Hover                   Image zoom around 1.02;
                                                  subtle lift

  Add to cart             Click                   Button feedback and
                                                  cart count update

  Cart icon               Click                   Opens cart drawer or
                                                  cart page

  Search                  Focus/click             Search panel or input
                                                  expands

  Section content         On scroll               Soft fade/short upward
                                                  reveal, optional

  Accordion               Open/close              Height and icon
                                                  transition

  Form submit             Submit                  Clear loading and
                                                  success/error feedback
  -----------------------------------------------------------------------

## 10.3 Timing estimates

-   Micro-interactions: 150--220 ms.
-   Dropdown/drawer: 200--300 ms.
-   Image hover: 250--400 ms.
-   Scroll reveal: 350--550 ms.
-   Use ease-out for entering elements and ease-in-out for reversible
    state changes.

These are recommended timing ranges, not values observed in the
reference.

## 10.4 Functional feedback

Every interactive element must have a visible result: - Add to cart
confirms the item was added. - Invalid form input explains how to fix
it. - Empty cart provides a helpful way back to shopping. - Search with
no results offers a reset or category path. - Out-of-stock products
explain availability and alternatives. - Order submission shows
confirmation and next steps.

------------------------------------------------------------------------

# 11. Responsive design rules and breakpoints

The screenshot does not include alternate viewport layouts. The
following breakpoints are recommended starting points and should be
validated with real content.

  ------------------------------------------------------------------------
  Name                                         Width Layout guidance
  --------------------- ---------------------------- ---------------------
  Small mobile                           320--374 px Single-column hero,
                                                     compact spacing, 1--2
                                                     product columns

  Mobile                                 375--767 px Stacked sections,
                                                     compact header,
                                                     2-column product grid
                                                     where legible

  Tablet                                768--1023 px Hero may remain split
                                                     if content fits; 2--3
                                                     grid columns

  Small desktop                        1024--1279 px Full navigation, 3--4
                                                     product columns

  Large desktop                    1280 px and above Full editorial
                                                     layout, 5 product
                                                     columns where card
                                                     width permits
  ------------------------------------------------------------------------

## 11.1 Responsive hero

-   Wide desktop: split layout with text and large lifestyle image.
-   Tablet: maintain split only if headline, paragraph, and buttons have
    sufficient width; otherwise stack.
-   Mobile: text first, image second, or use a carefully art-directed
    image after the heading.
-   CTAs should stack or wrap without becoming cramped.
-   Trust/value points should become a compact two- or three-item row,
    or a stacked list.

## 11.2 Responsive grids

-   Wide desktop: six category tiles and five product cards only if
    labels and images remain clear.
-   Tablet: three category tiles per row; two or three product cards per
    row.
-   Mobile: two category tiles per row; two product cards per row when
    readable.
-   At very narrow widths, use one-column featured product cards if the
    two-column layout makes prices or controls difficult to read.
-   Avoid horizontal overflow.

------------------------------------------------------------------------

# 12. Mobile-specific UX

Mobile shopping should be treated as a first-class experience, not a
compressed desktop page.

-   Keep the cart accessible in the header.
-   Use a compact menu drawer with clear section labels.
-   Make search easy to open and use.
-   Keep product images large enough to inspect.
-   Use minimum 44 × 44 px tap targets.
-   Place key product options before the add-to-cart action.
-   Use a clear sticky purchase bar on product detail pages only if it
    does not obscure content.
-   Keep delivery date and pickup choices easy to operate.
-   Ensure forms use appropriate mobile keyboard types.
-   Do not rely on hover to reveal product actions.
-   Keep review text and policy details readable.
-   Use accordions for secondary information such as ingredients,
    storage, and delivery policy.
-   Avoid auto-rotating carousels; if a carousel exists, provide
    controls and accessible labels.

------------------------------------------------------------------------

# 13. Image and asset guidelines

Photography is central to the design quality.

## 13.1 Photography direction

Use: - Natural window light. - Warm but accurate white balance. - Soft
shadows. - Neutral linen, ceramic, wood, and stone props. - Close-up
details of frosting, crumb, fruit, chocolate, and decoration. - A mix of
full-cake hero images and detail crops. - Consistent styling across
category and product images.

Avoid: - Overly saturated filters. - Harsh flash. - Busy backgrounds. -
Mixed image resolutions. - Text baked into product photos. -
Artificial-looking cutouts unless the brand intentionally uses a studio
catalogue style.

## 13.2 Asset roles

  Asset              Recommended treatment
  ------------------ -----------------------------------------------------------
  Logo               Original vector or high-resolution transparent asset
  Hero               Wide lifestyle image, art-directed for desktop and mobile
  Category tiles     Consistent crop and lighting
  Product cards      Consistent angle, background, and ratio
  Brand story        Human, process-led bakery photograph
  Testimonials       Customer-approved portraits or initials
  Decorative marks   Original subtle botanical/bakery line art

## 13.3 Image performance

-   Use responsive image sizes.
-   Prefer modern formats such as WebP or AVIF when supported.
-   Compress without visible quality loss.
-   Reserve image dimensions to prevent layout shift.
-   Lazy-load below-the-fold imagery.
-   Prioritize the hero image because it is likely to be the largest
    visual element.
-   Provide meaningful alt text for informative images; use empty alt
    text for purely decorative images.

------------------------------------------------------------------------

# 14. Component design specifications

The following component inventory should be designed as a consistent
system.

  -----------------------------------------------------------------------
  Component               Required content/states Visual direction
  ----------------------- ----------------------- -----------------------
  Site header             Logo, links, search,    Slim, warm, minimal
                          account, cart           

  Mobile menu             Navigation, close       Simple drawer/panel
                          control                 

  Hero                    Eyebrow, headline,      Editorial split
                          copy, CTAs, image       composition

  Value proposition       Icon, short title,      Lightweight, line-icon
                          supporting line         style

  Section heading         Eyebrow, title,         Serif title, compact
                          optional action         overline

  Category tile           Image, label, arrow     Soft neutral card

  Product card            Image, badge, name,     Image-led, quiet
                          descriptor, price,      surface
                          action                  

  Product gallery         Main image, thumbnails  Large, consistent crops

  Product options         Size, flavour, date,    Clear labels and
                          message                 selected states

  Review card             Rating, quote,          Raised warm surface
                          attribution             

  Story block             Image, title,           Editorial two-column
                          paragraph, CTA, proof   layout
                          points                  

  Newsletter form         Label, email field,     Simple, high-contrast
                          submit, consent         form

  Footer                  Brand, links, signup,   Dark cocoa surface
                          socials, legal          

  Cart drawer             Items, quantity,        Clear hierarchy and
                          subtotal, checkout      focus management

  Toast/notification      Success/error message   Compact, accessible
                                                  feedback

  Accordion               Label, content,         Minimal divider-based
                          open/closed state       styling

  Badge                   Short status            Small, restrained label
  -----------------------------------------------------------------------

## 14.1 Component consistency rules

-   Reuse the same button heights, radii, and typography.
-   Keep card image ratios consistent within each content group.
-   Use the same icon stroke weight throughout.
-   Use consistent spacing between section eyebrow, heading, and body.
-   Use shared color tokens rather than one-off colors.
-   Ensure every component has hover, focus, active, disabled, and
    loading states where applicable.

------------------------------------------------------------------------

# 15. Accessibility and usability guidelines

Premium design must remain inclusive and usable.

## 15.1 Keyboard and screen reader

-   All links, buttons, menus, forms, and product options must be
    keyboard accessible.
-   Provide a visible focus indicator.
-   Use semantic headings in a logical order.
-   Give icon-only buttons accessible names.
-   Ensure menus and drawers manage focus correctly.
-   Announce cart updates and form outcomes to assistive technology.
-   Do not use color alone to communicate errors, selected states, or
    availability.

## 15.2 Content and readability

-   Maintain adequate contrast.
-   Use plain language for ordering and delivery information.
-   Label all form fields.
-   Explain required fields before submission.
-   Make allergen and dietary information easy to find.
-   Use descriptive link text instead of repeated "Click here".
-   Avoid tiny text in footer links and product metadata.

## 15.3 Motion and input

-   Respect `prefers-reduced-motion`.
-   Do not make essential information appear only through animation.
-   Support touch, keyboard, and pointer input.
-   Provide enough spacing between adjacent controls to reduce
    accidental taps.
-   Ensure validation errors are specific and actionable.

## 15.4 Commerce trust

-   Show delivery and pickup constraints before checkout.
-   Clearly state taxes, delivery charges, and order minimums when
    applicable.
-   Do not imply a cake is allergen-free unless the business can
    substantiate it.
-   Make cancellation, refund, and custom-order policies easy to locate.
-   Never fabricate customer reviews, ratings, certifications, or
    ingredient claims.

------------------------------------------------------------------------

# 16. Frontend implementation recommendations

This is design-system and architecture guidance only; it is not website
code or a development prompt.

## 16.1 Design tokens

Maintain centralized tokens for: - Colors. - Typography. - Spacing. -
Content widths. - Breakpoints. - Radii. - Borders. - Shadows. - Motion
durations and easing.

Avoid hard-coded, inconsistent values across individual components.

## 16.2 Component architecture

Organize the interface around reusable components: - Global shell:
header, navigation, footer. - Marketing sections: hero, value
propositions, category grid, story, testimonials. - Commerce components:
product card, product grid, filters, product gallery, options, cart. -
Feedback components: toast, loading, empty state, error state. - Form
components: input, select, date selection, textarea, checkbox.

Keep presentation separate from product data so that the same product
card can be reused across best sellers, category pages, and
recommendations.

## 16.3 Content and data considerations

Product content should support: - Product name and slug. -
Description. - Price and optional sale price. - Images and image alt
text. - Category. - Availability. - Size/serving options. - Flavour
options. - Dietary labels where accurate. - Allergen information. -
Preparation lead time. - Delivery/pickup eligibility. - Customization
availability.

## 16.4 Performance

-   Prioritize hero image loading.
-   Prevent layout shifts by reserving image dimensions.
-   Lazy-load below-the-fold images.
-   Avoid unnecessary animation libraries or effects.
-   Keep product grids responsive and stable while loading.
-   Provide skeleton or loading states that match the final card
    geometry.
-   Test on mid-range mobile devices and slower connections.

## 16.5 Design QA

Review the page at all target widths and with: - Short and long product
names. - Missing product images. - Different price lengths. -
Out-of-stock products. - Empty cart. - Form errors. - Long category
names. - Large text settings. - Keyboard-only navigation. -
Reduced-motion settings.

------------------------------------------------------------------------

# 17. Design quality checklist

Before considering the design ready, verify the following.

### Brand and visual identity

-   [ ] Brand name and logo are original.
-   [ ] Warm bakery aesthetic is consistent across all pages.
-   [ ] Ivory, cocoa, and caramel palette is used consistently.
-   [ ] Serif and sans-serif typography are paired intentionally.
-   [ ] Product photography feels cohesive and appetizing.

### Layout and hierarchy

-   [ ] Hero communicates what the bakery sells within a few seconds.
-   [ ] Primary CTA is immediately visible.
-   [ ] Categories are easy to scan.
-   [ ] Product cards show name and price clearly.
-   [ ] Story and testimonials support trust without interrupting
    shopping.
-   [ ] Footer contains useful navigation and policies.

### Commerce usability

-   [ ] Customers can find products by category.
-   [ ] Product details explain size, flavour, price, and availability.
-   [ ] Delivery/pickup date and lead time are clear.
-   [ ] Cart quantity and removal controls are obvious.
-   [ ] Checkout costs and next steps are transparent.
-   [ ] Custom-order process is understandable.

### Interaction

-   [ ] Buttons have all necessary states.
-   [ ] Product actions work without hover.
-   [ ] Cart updates provide feedback.
-   [ ] Search and navigation are accessible.
-   [ ] Motion is subtle and respects reduced-motion settings.

### Responsive behavior

-   [ ] No horizontal overflow at 320 px.
-   [ ] Mobile navigation is easy to use.
-   [ ] Product grids adapt cleanly.
-   [ ] Hero image and text remain well ordered.
-   [ ] Touch targets are sufficiently large.
-   [ ] Forms are comfortable to complete on mobile.

### Accessibility and quality

-   [ ] Text and controls meet contrast requirements.
-   [ ] Focus states are visible.
-   [ ] Images have appropriate alt text.
-   [ ] Forms have labels and useful error messages.
-   [ ] Headings are semantically ordered.
-   [ ] No fabricated testimonials or unsupported product claims are
    present.

------------------------------------------------------------------------

# 18. Implementation priorities

Use the following order to preserve design consistency and reduce
rework.

## Priority 1 --- Brand foundation

1.  Confirm original bakery name and brand identity.
2.  Finalize logo and photography direction.
3.  Confirm color palette and typography.
4.  Establish spacing, container, radius, and component tokens.

## Priority 2 --- Core shopping experience

1.  Header and navigation.
2.  Homepage hero.
3.  Category tiles.
4.  Product cards and product grid.
5.  Product detail layout.
6.  Cart and checkout visual patterns.

## Priority 3 --- Trust and storytelling

1.  Brand story.
2.  Value propositions.
3.  Customer reviews using real approved content.
4.  Gallery and custom-order information.
5.  Footer and policy navigation.

## Priority 4 --- Interaction and responsive polish

1.  Hover, focus, pressed, loading, and disabled states.
2.  Cart and search interactions.
3.  Mobile menu and responsive layouts.
4.  Subtle motion.
5.  Reduced-motion behavior and accessibility checks.

## Priority 5 --- Quality assurance

1.  Review all target breakpoints.
2.  Test long and short content.
3.  Test empty, error, and success states.
4.  Check image loading and layout stability.
5.  Run contrast, keyboard, and screen-reader checks.

------------------------------------------------------------------------

# Final design direction summary

**Design direction:** Premium editorial artisan bakery e-commerce.

**Core mood:** Warm, handcrafted, elegant, welcoming, and
product-focused.

**Visual foundation:** Warm ivory backgrounds, cocoa typography,
chocolate-brown primary actions, muted caramel accents, refined serif
headings, and clean sans-serif interface text.

**Layout foundation:** Minimal header; split editorial hero; image-led
category tiles; compact best-seller product grid; brand-story feature;
testimonials; and a dark cocoa footer.

**Commerce improvements beyond the reference:** Clear cake size and
flavour selection, dietary/allergen details, delivery and pickup
scheduling, custom-order enquiry flow, cart feedback, and transparent
checkout information.

**Responsive principle:** Preserve the warm editorial character while
simplifying the layout for touch-first mobile shopping.

**Originality principle:** Borrow the reference's atmosphere and
hierarchy, but use original branding, content, product photography, and
carefully adapted layouts.

This document is the primary design blueprint. Where the screenshot
provides direct visual evidence, the specification follows it; where it
does not, the document provides clearly labeled recommendations and
estimates that should be validated during design implementation.
