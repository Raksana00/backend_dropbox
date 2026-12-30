// Image formats that browsers can show. HEIC (iPhone) is missing on purpose: Chrome, Edge and Firefox cannot open it.
export const isImage = (path) => /\.(png|jpe?g|jfif|gif|webp|avif|bmp|svg)$/i.test(path);
