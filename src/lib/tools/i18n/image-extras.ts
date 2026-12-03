import type { ToolI18nBundle } from "../types";

const CONVERT_EN = { format: "Target format", quality: "Quality (JPEG/WebP/AVIF)" };
const CONVERT_TR = { format: "Hedef biçim", quality: "Kalite (JPEG/WebP/AVIF)" };

export const imageExtrasEN: ToolI18nBundle = {
  "jpg-to-png": {
    name: "JPG to PNG",
    short: "Convert JPG images to PNG, one or many",
    description: "Convert JPG images to PNG for lossless copies that stay sharp through later edits. Batch conversion, adjustable quality, and nothing is uploaded.",
    keywords: ["jpg to png", "convert jpg to png", "jpg png converter"],
    options: CONVERT_EN
  },
  "png-to-jpg": {
    name: "PNG to JPG",
    short: "Convert PNG images to JPG, one or many",
    description: "Convert PNG images to JPG for small files that open everywhere. Batch conversion, adjustable quality, and nothing is uploaded.",
    keywords: ["png to jpg", "convert png to jpg", "png jpg converter"],
    options: CONVERT_EN
  },
  "jpg-to-webp": {
    name: "JPG to WebP",
    short: "Convert JPG images to WebP, one or many",
    description: "Convert JPG images to WebP for much smaller files for the web. Batch conversion, adjustable quality, and nothing is uploaded.",
    keywords: ["jpg to webp", "convert jpg to webp", "jpg webp converter"],
    options: CONVERT_EN
  },
  "png-to-webp": {
    name: "PNG to WebP",
    short: "Convert PNG images to WebP, one or many",
    description: "Convert PNG images to WebP for much smaller files for the web. Batch conversion, adjustable quality, and nothing is uploaded.",
    keywords: ["png to webp", "convert png to webp", "png webp converter"],
    options: CONVERT_EN
  },
  "webp-to-jpg": {
    name: "WebP to JPG",
    short: "Convert WebP images to JPG, one or many",
    description: "Convert WebP images to JPG for small files that open everywhere. Batch conversion, adjustable quality, and nothing is uploaded.",
    keywords: ["webp to jpg", "convert webp to jpg", "webp jpg converter"],
    options: CONVERT_EN
  },
  "webp-to-png": {
    name: "WebP to PNG",
    short: "Convert WebP images to PNG, one or many",
    description: "Convert WebP images to PNG for lossless copies that stay sharp through later edits. Batch conversion, adjustable quality, and nothing is uploaded.",
    keywords: ["webp to png", "convert webp to png", "webp png converter"],
    options: CONVERT_EN
  },
  "avif-to-jpg": {
    name: "AVIF to JPG",
    short: "Convert AVIF images to JPG, one or many",
    description: "Convert AVIF images to JPG for small files that open everywhere. Batch conversion, adjustable quality, and nothing is uploaded.",
    keywords: ["avif to jpg", "convert avif to jpg", "avif jpg converter"],
    options: CONVERT_EN
  },
  "avif-to-png": {
    name: "AVIF to PNG",
    short: "Convert AVIF images to PNG, one or many",
    description: "Convert AVIF images to PNG for lossless copies that stay sharp through later edits. Batch conversion, adjustable quality, and nothing is uploaded.",
    keywords: ["avif to png", "convert avif to png", "avif png converter"],
    options: CONVERT_EN
  },
  "bmp-to-png": {
    name: "BMP to PNG",
    short: "Convert BMP images to PNG, one or many",
    description: "Convert BMP images to PNG for lossless copies that stay sharp through later edits. Batch conversion, adjustable quality, and nothing is uploaded.",
    keywords: ["bmp to png", "convert bmp to png", "bmp png converter"],
    options: CONVERT_EN
  },
  "gif-to-png": {
    name: "GIF to PNG",
    short: "Convert GIF images to PNG, one or many",
    description: "Convert GIF images to PNG for lossless copies that stay sharp through later edits. Batch conversion, adjustable quality, and nothing is uploaded. Only the first frame of an animated GIF is kept.",
    keywords: ["gif to png", "convert gif to png", "gif png converter"],
    options: CONVERT_EN
  },
  "remove-metadata": {
    name: "Remove Image Metadata",
    short: "Strip EXIF and GPS without re-encoding",
    description: "Remove EXIF, GPS location, camera details, XMP, IPTC and comments from JPEG, PNG and WebP files. The pixels are copied byte for byte, so quality never drops.",
    keywords: ["remove exif", "remove metadata", "strip gps", "exif remover"],
    options: {
      removed: "Removed",
      clean: "No metadata found.",
      unsupported: "Only JPEG, PNG and WebP can be cleaned without re-encoding.",
      download: "Download",
      note: "Pixels are copied byte for byte, so quality never drops. Orientation is kept so photos do not turn sideways."
    }
  }
};

export const imageExtrasTR: ToolI18nBundle = {
  "jpg-to-png": {
    name: "JPG'den PNG'ye",
    short: "JPG görselleri PNG biçimine çevirin",
    description: "JPG görsellerini sonraki düzenlemelerde de bozulmayan kayıpsız kopyalar için PNG biçimine çevirin. Toplu dönüştürme ve ayarlanabilir kalite; hiçbir şey yüklenmez.",
    keywords: ["jpg png çevirme", "jpg to png", "jpg dönüştürücü"],
    options: CONVERT_TR
  },
  "png-to-jpg": {
    name: "PNG'den JPG'ye",
    short: "PNG görselleri JPG biçimine çevirin",
    description: "PNG görsellerini her yerde açılan küçük dosyalar için JPG biçimine çevirin. Toplu dönüştürme ve ayarlanabilir kalite; hiçbir şey yüklenmez.",
    keywords: ["png jpg çevirme", "png to jpg", "png dönüştürücü"],
    options: CONVERT_TR
  },
  "jpg-to-webp": {
    name: "JPG'den WebP'ye",
    short: "JPG görselleri WebP biçimine çevirin",
    description: "JPG görsellerini web için çok daha küçük dosyalar için WebP biçimine çevirin. Toplu dönüştürme ve ayarlanabilir kalite; hiçbir şey yüklenmez.",
    keywords: ["jpg webp çevirme", "jpg to webp", "jpg dönüştürücü"],
    options: CONVERT_TR
  },
  "png-to-webp": {
    name: "PNG'den WebP'ye",
    short: "PNG görselleri WebP biçimine çevirin",
    description: "PNG görsellerini web için çok daha küçük dosyalar için WebP biçimine çevirin. Toplu dönüştürme ve ayarlanabilir kalite; hiçbir şey yüklenmez.",
    keywords: ["png webp çevirme", "png to webp", "png dönüştürücü"],
    options: CONVERT_TR
  },
  "webp-to-jpg": {
    name: "WebP'den JPG'ye",
    short: "WebP görselleri JPG biçimine çevirin",
    description: "WebP görsellerini her yerde açılan küçük dosyalar için JPG biçimine çevirin. Toplu dönüştürme ve ayarlanabilir kalite; hiçbir şey yüklenmez.",
    keywords: ["webp jpg çevirme", "webp to jpg", "webp dönüştürücü"],
    options: CONVERT_TR
  },
  "webp-to-png": {
    name: "WebP'den PNG'ye",
    short: "WebP görselleri PNG biçimine çevirin",
    description: "WebP görsellerini sonraki düzenlemelerde de bozulmayan kayıpsız kopyalar için PNG biçimine çevirin. Toplu dönüştürme ve ayarlanabilir kalite; hiçbir şey yüklenmez.",
    keywords: ["webp png çevirme", "webp to png", "webp dönüştürücü"],
    options: CONVERT_TR
  },
  "avif-to-jpg": {
    name: "AVIF'ten JPG'ye",
    short: "AVIF görselleri JPG biçimine çevirin",
    description: "AVIF görsellerini her yerde açılan küçük dosyalar için JPG biçimine çevirin. Toplu dönüştürme ve ayarlanabilir kalite; hiçbir şey yüklenmez.",
    keywords: ["avif jpg çevirme", "avif to jpg", "avif dönüştürücü"],
    options: CONVERT_TR
  },
  "avif-to-png": {
    name: "AVIF'ten PNG'ye",
    short: "AVIF görselleri PNG biçimine çevirin",
    description: "AVIF görsellerini sonraki düzenlemelerde de bozulmayan kayıpsız kopyalar için PNG biçimine çevirin. Toplu dönüştürme ve ayarlanabilir kalite; hiçbir şey yüklenmez.",
    keywords: ["avif png çevirme", "avif to png", "avif dönüştürücü"],
    options: CONVERT_TR
  },
  "bmp-to-png": {
    name: "BMP'den PNG'ye",
    short: "BMP görselleri PNG biçimine çevirin",
    description: "BMP görsellerini sonraki düzenlemelerde de bozulmayan kayıpsız kopyalar için PNG biçimine çevirin. Toplu dönüştürme ve ayarlanabilir kalite; hiçbir şey yüklenmez.",
    keywords: ["bmp png çevirme", "bmp to png", "bmp dönüştürücü"],
    options: CONVERT_TR
  },
  "gif-to-png": {
    name: "GIF'ten PNG'ye",
    short: "GIF görselleri PNG biçimine çevirin",
    description: "GIF görsellerini sonraki düzenlemelerde de bozulmayan kayıpsız kopyalar için PNG biçimine çevirin. Toplu dönüştürme ve ayarlanabilir kalite; hiçbir şey yüklenmez. Hareketli GIF'lerin yalnızca ilk karesi alınır.",
    keywords: ["gif png çevirme", "gif to png", "gif dönüştürücü"],
    options: CONVERT_TR
  },
  "remove-metadata": {
    name: "Görsel Meta Verisini Silme",
    short: "EXIF ve GPS bilgisini yeniden kodlamadan silin",
    description: "JPEG, PNG ve WebP dosyalarından EXIF, GPS konumu, kamera bilgisi, XMP, IPTC ve yorumları silin. Pikseller bayt bayt kopyalanır, kalite hiç düşmez.",
    keywords: ["exif silme", "meta veri silme", "konum bilgisi silme", "gps silme"],
    options: {
      removed: "Silinen",
      clean: "Meta veri bulunamadı.",
      unsupported: "Yalnızca JPEG, PNG ve WebP yeniden kodlamadan temizlenebilir.",
      download: "İndir",
      note: "Pikseller bayt bayt kopyalanır, kalite hiç düşmez. Yön bilgisi korunur, fotoğraflar yan dönmez."
    }
  }
};
