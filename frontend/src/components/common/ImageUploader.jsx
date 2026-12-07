import { ImagePlus } from 'lucide-react';
import { useRef } from 'react';
import { Button } from './UiComponents.jsx';

export function ImageUploader({
  onFilesSelected,
  multiple = false,
  loading = false,
  label = 'Upload Image',
  accept = 'image/jpeg,image/png,image/webp,image/avif',
}) {
  const inputRef = useRef(null);

  const handleChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length && onFilesSelected) {
      onFilesSelected(files);
    }
    e.target.value = '';
  };

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleChange}
        className="hidden"
      />
      <Button
        variant="secondary"
        loading={loading}
        onClick={() => inputRef.current?.click()}
      >
        <ImagePlus className="w-4 h-4" />
        {label}
      </Button>
    </div>
  );
}
