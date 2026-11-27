// A blog picture: WebP at 640 / 1280 (/ 1920) px, with its colour behind it while it loads.
export default function BlogPic({ image, alt = '', sizes = '100vw', eager = false, className }) {
  const files = image.files;
  const [w, f] = files[files.length - 1];
  return (
    <img className={className} src={'/' + (files.find(([fw]) => fw >= 1280) || files[files.length - 1])[1]}
      srcSet={files.map(([fw, ff]) => `/${ff} ${fw}w`).join(', ')} sizes={sizes} width={w} height={image.h} alt={alt}
      loading={eager ? undefined : 'lazy'} decoding="async" style={{ backgroundColor: image.color }} />
  );
}
