import type { ToolI18nBundle } from "../types";

const CONTROLS_EN = { start: "Start", pause: "Pause", resume: "Resume", reset: "Reset", stop: "Stop", play: "Play", on: "On", off: "Off" };
const CONTROLS_TR = { start: "Başlat", pause: "Duraklat", resume: "Devam et", reset: "Sıfırla", stop: "Durdur", play: "Çal", on: "Açık", off: "Kapalı" };

export const widgetsEN: ToolI18nBundle = {
  stopwatch: {
    name: "Stopwatch",
    short: "Precise stopwatch with laps",
    description: "A precise online stopwatch with lap times and keyboard shortcuts: Space to start and stop, L for a lap, R to reset.",
    keywords: ["stopwatch", "online stopwatch", "lap timer"],
    options: { ...CONTROLS_EN, lap: "Lap", keys: "Space starts and stops, L records a lap, R resets.", lapNumber: "Lap", lapTime: "Lap time", total: "Total" }
  },
  timer: {
    name: "Countdown Timer",
    short: "Minutes and seconds with an alarm",
    description: "Set minutes and seconds or pick a preset, and an alarm sounds when time is up. The remaining time shows in the tab title.",
    keywords: ["timer", "countdown timer", "online timer", "alarm"],
    options: { ...CONTROLS_EN, minutes: "Minutes", seconds: "Seconds", minutesShort: "min", done: "Time is up" }
  },
  "pomodoro-timer": {
    name: "Pomodoro Timer",
    short: "Focus and break rounds with sound",
    description: "Work in focused rounds with short and long breaks, a sound at every switch and a count of completed sessions.",
    keywords: ["pomodoro", "pomodoro timer", "focus timer"],
    options: {
      ...CONTROLS_EN,
      focus: "Focus",
      shortBreak: "Short break",
      longBreak: "Long break",
      focusMinutes: "Focus (minutes)",
      shortMinutes: "Short break (minutes)",
      longMinutes: "Long break (minutes)",
      every: "Long break after this many rounds",
      autoStart: "Start the next round automatically",
      completed: "Completed rounds",
      skip: "Skip"
    }
  },
  "countdown-timer": {
    name: "Countdown to a Date",
    short: "Live countdown to any date",
    description: "A live countdown in days, hours, minutes and seconds to any date and time, or the time since it has passed.",
    keywords: ["countdown", "days until", "countdown to date"],
    options: {
      defaultTitle: "New Year",
      title: "Title",
      date: "Date",
      time: "Time",
      days: "days",
      hours: "hours",
      minutes: "minutes",
      seconds: "seconds",
      since: "Since",
      until: "Until"
    }
  },
  "world-clock": {
    name: "World Clock",
    short: "Current time across time zones",
    description: "See the current time and date in cities around the world and how far each is from your own time. Add any time zone.",
    keywords: ["world clock", "time zones", "current time"],
    options: { addZone: "Add a time zone", add: "Add", local: "Your time", hoursShort: "h", remove: "Remove" }
  },
  metronome: {
    name: "Metronome",
    short: "Accurate clicks from 30 to 260 BPM",
    description: "A sample-accurate metronome with accents, any number of beats per bar and tap tempo.",
    keywords: ["metronome", "online metronome", "bpm"],
    options: { ...CONTROLS_EN, tempo: "Tempo (BPM)", beats: "Beats per bar", accent: "Accent the first beat", tap: "Tap tempo" }
  },
  "tone-generator": {
    name: "Tone Generator",
    short: "Sine, square, saw and triangle tones",
    description: "Play a pure tone at any frequency from 20 Hz to 20 kHz in four waveforms, for tuning, testing speakers or hearing checks.",
    keywords: ["tone generator", "frequency generator", "test tone", "hz"],
    options: {
      ...CONTROLS_EN,
      frequency: "Frequency (Hz)",
      sweep: "Sweep",
      waveform: "Waveform",
      "wave:sine": "Sine",
      "wave:square": "Square",
      "wave:sawtooth": "Sawtooth",
      "wave:triangle": "Triangle",
      volume: "Volume",
      warning: "Start quietly. High volumes and frequencies can damage hearing and speakers."
    }
  },
  "noise-generator": {
    name: "White, Pink and Brown Noise",
    short: "Noise for focus, sleep and testing",
    description: "Play endless white, pink or brown noise generated on your device, for focus, sleep or acoustic tests.",
    keywords: ["white noise", "pink noise", "brown noise", "noise generator"],
    options: {
      ...CONTROLS_EN,
      color: "Noise color",
      "color:white": "White",
      "color:pink": "Pink",
      "color:brown": "Brown",
      volume: "Volume",
      "about:white": "Equal energy at every frequency, bright and hissy.",
      "about:pink": "Softer highs, like steady rain. A common choice for focus.",
      "about:brown": "Deep and rumbling, like a distant waterfall."
    }
  },
  "qr-scanner": {
    name: "QR Code Scanner",
    short: "Read QR codes and barcodes from images or the camera",
    description: "Read QR codes and barcodes from a photo, a screenshot or your camera. Images never leave your device.",
    keywords: ["qr scanner", "qr code reader", "barcode scanner", "scan qr"],
    options: {
      open: "Open",
      copy: "Copy",
      failed: "This image could not be read.",
      noCamera: "The camera could not be opened. Allow camera access or choose an image instead.",
      stopCamera: "Stop camera",
      useCamera: "Scan with camera",
      reading: "Reading...",
      none: "No QR code or barcode was found in this image.",
      privacy: "Images and camera frames are read on your device and never uploaded."
    }
  }
};

export const widgetsTR: ToolI18nBundle = {
  stopwatch: {
    name: "Kronometre",
    short: "Tur kayıtlı hassas kronometre",
    description: "Tur süreleri ve klavye kısayollarıyla hassas çevrim içi kronometre: Boşluk başlatır ve durdurur, L tur alır, R sıfırlar.",
    keywords: ["kronometre", "online kronometre", "tur sayacı"],
    options: { ...CONTROLS_TR, lap: "Tur", keys: "Boşluk başlatır ve durdurur, L tur alır, R sıfırlar.", lapNumber: "Tur", lapTime: "Tur süresi", total: "Toplam" }
  },
  timer: {
    name: "Geri Sayım Sayacı",
    short: "Dakika ve saniye, süre bitince alarm",
    description: "Dakika ve saniye girin ya da hazır bir süre seçin; süre dolunca alarm çalar. Kalan süre sekme başlığında da görünür.",
    keywords: ["geri sayım", "zamanlayıcı", "online sayaç", "alarm"],
    options: { ...CONTROLS_TR, minutes: "Dakika", seconds: "Saniye", minutesShort: "dk", done: "Süre doldu" }
  },
  "pomodoro-timer": {
    name: "Pomodoro Sayacı",
    short: "Sesli odak ve mola turları",
    description: "Kısa ve uzun molalarla odaklı turlar halinde çalışın; her geçişte ses çalar, tamamlanan turlar sayılır.",
    keywords: ["pomodoro", "pomodoro sayacı", "odak sayacı"],
    options: {
      ...CONTROLS_TR,
      focus: "Odak",
      shortBreak: "Kısa mola",
      longBreak: "Uzun mola",
      focusMinutes: "Odak (dakika)",
      shortMinutes: "Kısa mola (dakika)",
      longMinutes: "Uzun mola (dakika)",
      every: "Uzun mola için tur sayısı",
      autoStart: "Sonraki tur kendiliğinden başlasın",
      completed: "Tamamlanan tur",
      skip: "Atla"
    }
  },
  "countdown-timer": {
    name: "Tarihe Geri Sayım",
    short: "Herhangi bir tarihe canlı geri sayım",
    description: "Herhangi bir tarih ve saate gün, saat, dakika ve saniye olarak canlı geri sayım; tarih geçtiyse aradan geçen süre.",
    keywords: ["geri sayım", "kaç gün kaldı", "tarihe kalan süre"],
    options: {
      defaultTitle: "Yeni yıl",
      title: "Başlık",
      date: "Tarih",
      time: "Saat",
      days: "gün",
      hours: "saat",
      minutes: "dakika",
      seconds: "saniye",
      since: "Şu tarihten beri:",
      until: "Şu tarihe kadar:"
    }
  },
  "world-clock": {
    name: "Dünya Saati",
    short: "Saat dilimlerinde şu anki saat",
    description: "Dünyanın dört bir yanındaki şehirlerde şu anki saati ve tarihi, her birinin sizin saatinizden farkıyla görün. Dilediğiniz saat dilimini ekleyin.",
    keywords: ["dünya saati", "saat dilimleri", "şu an saat kaç"],
    options: { addZone: "Saat dilimi ekle", add: "Ekle", local: "Sizin saatiniz", hoursShort: "sa", remove: "Kaldır" }
  },
  metronome: {
    name: "Metronom",
    short: "30 ile 260 BPM arası hassas vuruş",
    description: "Vurgu, istediğiniz ölçü ve dokunarak tempo bulma özellikli, örnek hassasiyetinde çalışan metronom.",
    keywords: ["metronom", "online metronom", "bpm"],
    options: { ...CONTROLS_TR, tempo: "Tempo (BPM)", beats: "Ölçüdeki vuruş", accent: "İlk vuruşu vurgula", tap: "Dokunarak tempo" }
  },
  "tone-generator": {
    name: "Ses Tonu Üretici",
    short: "Sinüs, kare, testere ve üçgen dalga",
    description: "20 Hz ile 20 kHz arasında istediğiniz frekansta dört dalga biçiminde saf ton çalın; akort, hoparlör testi ya da işitme kontrolü için.",
    keywords: ["ton üretici", "frekans üretici", "test sesi", "hz"],
    options: {
      ...CONTROLS_TR,
      frequency: "Frekans (Hz)",
      sweep: "Tarama",
      waveform: "Dalga biçimi",
      "wave:sine": "Sinüs",
      "wave:square": "Kare",
      "wave:sawtooth": "Testere",
      "wave:triangle": "Üçgen",
      volume: "Ses düzeyi",
      warning: "Sesi kısık başlatın. Yüksek ses ve frekanslar kulağa ve hoparlöre zarar verebilir."
    }
  },
  "noise-generator": {
    name: "Beyaz, Pembe ve Kahverengi Gürültü",
    short: "Odak, uyku ve test için gürültü",
    description: "Cihazınızda üretilen kesintisiz beyaz, pembe ya da kahverengi gürültüyü odaklanmak, uyumak ya da akustik test için çalın.",
    keywords: ["beyaz gürültü", "pembe gürültü", "kahverengi gürültü", "uyku sesi"],
    options: {
      ...CONTROLS_TR,
      color: "Gürültü rengi",
      "color:white": "Beyaz",
      "color:pink": "Pembe",
      "color:brown": "Kahverengi",
      volume: "Ses düzeyi",
      "about:white": "Her frekansta eşit enerji; parlak ve hışırtılı.",
      "about:pink": "Daha yumuşak tizler, sürekli yağmur gibi. Odak için sık tercih edilir.",
      "about:brown": "Derin ve gürleyen, uzaktan gelen bir şelale gibi."
    }
  },
  "qr-scanner": {
    name: "QR Kod Okuyucu",
    short: "Görselden ya da kameradan QR ve barkod okuyun",
    description: "Fotoğraftan, ekran görüntüsünden ya da kameradan QR kod ve barkod okuyun. Görseller cihazınızdan çıkmaz.",
    keywords: ["qr okuyucu", "qr kod okuma", "barkod okuyucu", "qr tara"],
    options: {
      open: "Aç",
      copy: "Kopyala",
      failed: "Bu görsel okunamadı.",
      noCamera: "Kamera açılamadı. Kamera iznini verin ya da bir görsel seçin.",
      stopCamera: "Kamerayı kapat",
      useCamera: "Kamerayla tara",
      reading: "Okunuyor...",
      none: "Bu görselde QR kod ya da barkod bulunamadı.",
      privacy: "Görseller ve kamera kareleri cihazınızda okunur, hiçbir yere yüklenmez."
    }
  }
};
