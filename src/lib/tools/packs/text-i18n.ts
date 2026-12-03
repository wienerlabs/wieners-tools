import type { ToolI18nBundle } from "../types";

type Entry = [name: string, short: string, description: string, keywords: string[], options?: Record<string, string>];

const bundle = (entries: Record<string, Entry>): ToolI18nBundle =>
  Object.fromEntries(
    Object.entries(entries).map(([slug, [name, short, description, keywords, options]]) => [
      slug,
      { name, short, description, keywords, ...(options ? { options } : {}) }
    ])
  );

const prefixed = (prefix: string, labels: Record<string, string>) =>
  Object.fromEntries(Object.entries(labels).map(([key, value]) => [`${prefix}:${key}`, value]));

const METRICS_EN: Record<string, string> = {
  words: "Words",
  characters: "Characters",
  charactersNoSpaces: "Characters without spaces",
  sentences: "Sentences",
  paragraphs: "Paragraphs",
  readingTime: "Reading time",
  speakingTime: "Speaking time",
  bytes: "Bytes (UTF-8)",
  letters: "Letters",
  digits: "Digits",
  spaces: "Spaces",
  punctuation: "Punctuation",
  lines: "Lines",
  uniqueWords: "Unique words",
  avgWordLength: "Average word length",
  avgSentenceLength: "Words per sentence",
  longestWord: "Longest word",
  readability: "Readability score",
  longestSentence: "Longest sentence (words)",
  shortestSentence: "Shortest sentence (words)",
  avgWordsPerParagraph: "Words per paragraph",
  longestParagraph: "Longest paragraph (words)",
  shortestParagraph: "Shortest paragraph (words)",
  nonBlankLines: "Non-blank lines",
  blankLines: "Blank lines",
  longestLine: "Longest line (characters)",
  avgLineLength: "Average line length",
  repeatedWords: "Repeated words",
  doubled: "Accidental doubles",
  repeatedPhrases: "Repeated phrases",
  word: "Word",
  count: "Count",
  paragraph: "Paragraph",
  phrase: "Phrase",
  found: "Found",
  replacements: "Replacements",
  removedLines: "Removed lines",
  tabs: "Tabs",
  invisible: "Invisible or odd spaces",
  trailing: "Lines with trailing spaces",
  redactions: "Redactions",
  format: "Shown as"
};

const METRICS_TR: Record<string, string> = {
  words: "Kelime",
  characters: "Karakter",
  charactersNoSpaces: "Boşluksuz karakter",
  sentences: "Cümle",
  paragraphs: "Paragraf",
  readingTime: "Okuma süresi",
  speakingTime: "Konuşma süresi",
  bytes: "Bayt (UTF-8)",
  letters: "Harf",
  digits: "Rakam",
  spaces: "Boşluk",
  punctuation: "Noktalama",
  lines: "Satır",
  uniqueWords: "Farklı kelime",
  avgWordLength: "Ortalama kelime uzunluğu",
  avgSentenceLength: "Cümle başına kelime",
  longestWord: "En uzun kelime",
  readability: "Okunabilirlik puanı",
  longestSentence: "En uzun cümle (kelime)",
  shortestSentence: "En kısa cümle (kelime)",
  avgWordsPerParagraph: "Paragraf başına kelime",
  longestParagraph: "En uzun paragraf (kelime)",
  shortestParagraph: "En kısa paragraf (kelime)",
  nonBlankLines: "Dolu satır",
  blankLines: "Boş satır",
  longestLine: "En uzun satır (karakter)",
  avgLineLength: "Ortalama satır uzunluğu",
  repeatedWords: "Tekrarlanan kelime",
  doubled: "Yanlışlıkla ikilenen",
  repeatedPhrases: "Tekrarlanan ifade",
  word: "Kelime",
  count: "Adet",
  paragraph: "Paragraf",
  phrase: "İfade",
  found: "Bulunan",
  replacements: "Değişiklik",
  removedLines: "Silinen satır",
  tabs: "Sekme",
  invisible: "Görünmez ya da farklı boşluk",
  trailing: "Sonunda boşluk olan satır",
  redactions: "Karartılan",
  format: "Gösterim"
};

const STYLES_EN: Record<string, string> = {
  bold: "Bold",
  italic: "Italic",
  boldItalic: "Bold italic",
  script: "Script",
  boldScript: "Bold script",
  fraktur: "Fraktur",
  boldFraktur: "Bold fraktur",
  doubleStruck: "Double-struck",
  sans: "Sans",
  sansBold: "Sans bold",
  sansItalic: "Sans italic",
  sansBoldItalic: "Sans bold italic",
  monospace: "Monospace",
  fullwidth: "Fullwidth",
  smallCaps: "Small caps",
  circled: "Circled",
  circledNegative: "Dark circles",
  squared: "Squared",
  squaredNegative: "Dark squares",
  upsideDown: "Upside down",
  strike: "Strikethrough",
  shortStrike: "Short strike",
  slash: "Slashed",
  underline: "Underlined"
};

const STYLES_TR: Record<string, string> = {
  bold: "Kalın",
  italic: "İtalik",
  boldItalic: "Kalın italik",
  script: "El yazısı",
  boldScript: "Kalın el yazısı",
  fraktur: "Gotik",
  boldFraktur: "Kalın gotik",
  doubleStruck: "Çift çizgili",
  sans: "Sans",
  sansBold: "Sans kalın",
  sansItalic: "Sans italik",
  sansBoldItalic: "Sans kalın italik",
  monospace: "Eş aralıklı",
  fullwidth: "Geniş",
  smallCaps: "Küçük büyük harf",
  circled: "Daire içinde",
  circledNegative: "Koyu daire",
  squared: "Kare içinde",
  squaredNegative: "Koyu kare",
  upsideDown: "Ters",
  strike: "Üstü çizili",
  shortStrike: "Kısa çizgi",
  slash: "Eğik çizgili",
  underline: "Altı çizili"
};

const DIRECTION_EN = { direction: "Direction", "direction:encode": "Encode", "direction:decode": "Decode" };
const DIRECTION_TR = { direction: "Yön", "direction:encode": "Kodla", "direction:decode": "Çöz" };
const STYLE_EN = { style: "Style", ...prefixed("style", STYLES_EN) };
const STYLE_TR = { style: "Stil", ...prefixed("style", STYLES_TR) };
const TURKISH_EN = { turkish: "Turkish letter rules (i/İ, ı/I)" };
const TURKISH_TR = { turkish: "Türkçe harf kuralları (i/İ, ı/I)" };
const CODE_CASE_EN = { ascii: "Plain ASCII letters (ç to c)", turkish: "Turkish letter rules" };
const CODE_CASE_TR = { ascii: "Türkçe harfleri sadeleştir (ç yerine c)", turkish: "Türkçe harf kuralları" };
const EXTRACT_EN = { unique: "Remove duplicates", sort: "Sort", lowercase: "Lowercase" };
const EXTRACT_TR = { unique: "Tekrarları kaldır", sort: "Sırala", lowercase: "Küçük harfe çevir" };
const MARKDOWN_BREAKS_EN = { breaks: "Single line breaks become <br>" };
const MARKDOWN_BREAKS_TR = { breaks: "Tek satır sonları <br> olsun" };
const BULLET_EN = { bullet: "Bullet", "bullet:-": "Dash (-)", "bullet:*": "Asterisk (*)" };
const BULLET_TR = { bullet: "Madde işareti", "bullet:-": "Tire (-)", "bullet:*": "Yıldız (*)" };

export const textPackEN = bundle({
  "word-counter": [
    "Word Counter",
    "Words, characters and reading time",
    "Count words, characters, sentences and paragraphs as you type, with an estimated reading time. Nothing is uploaded.",
    ["word count", "word counter", "character count", "count words"],
    METRICS_EN
  ],
  "text-cleaner": [
    "Text Cleaner",
    "Trim, dedupe and tidy messy text",
    "Clean pasted text in one pass: trim lines, collapse spaces, drop empty and duplicate lines, remove invisible characters, straighten quotes or strip HTML.",
    ["clean text", "remove spaces", "tidy text", "text cleanup"],
    {
      trimLines: "Trim each line",
      collapseSpaces: "Collapse repeated spaces",
      removeEmpty: "Remove empty lines",
      removeInvisible: "Remove invisible characters",
      dedupe: "Remove duplicate lines",
      straightQuotes: "Straighten quotes and dashes",
      stripHtml: "Strip HTML tags",
      sort: "Sort lines"
    }
  ],
  "find-replace": [
    "Find and Replace",
    "Plain or regex search and replace",
    "Replace every match in your text with plain text or a regular expression, with match case and whole word options and a live count.",
    ["find replace", "search and replace", "regex replace", "replace text"],
    { ...METRICS_EN, find: "Find", replace: "Replace with", regex: "Regular expression", caseSensitive: "Match case", wholeWord: "Whole words only" }
  ],
  "fancy-text-generator": [
    "Fancy Text Generator",
    "23 Unicode styles that paste anywhere",
    "Turn plain text into bold, italic, script, fraktur, bubble, small caps, upside down and more Unicode styles that keep their look in bios, posts and chats.",
    ["fancy text", "font generator", "instagram fonts", "unicode text", "cool text"],
    STYLES_EN
  ],
  "remove-duplicate-lines": [
    "Remove Duplicate Lines",
    "Keep the first copy of every line",
    "Delete repeated lines while keeping the first occurrence and the original order. Choose whether case and surrounding spaces count.",
    ["remove duplicates", "dedupe lines", "unique lines"],
    { ...METRICS_EN, caseSensitive: "Match case", trim: "Ignore surrounding spaces" }
  ],
  "sort-lines": [
    "Sort Lines",
    "Alphabetical, natural or by length",
    "Sort lines alphabetically with proper language rules, in natural number order or by length, and optionally drop duplicates and blank lines.",
    ["sort lines", "alphabetize", "sort list", "order lines"],
    {
      order: "Order",
      "order:az": "A to Z",
      "order:za": "Z to A",
      "order:natural": "Natural (2 before 10)",
      "order:length": "By length",
      caseSensitive: "Match case",
      unique: "Remove duplicates",
      removeEmpty: "Remove empty lines"
    }
  ],
  "extract-emails": [
    "Extract Emails",
    "Find every email address in text",
    "Pull every email address out of any text, deduplicated and lowercased if you like, one per line and ready to copy.",
    ["extract emails", "email extractor", "find emails"],
    { ...METRICS_EN, ...EXTRACT_EN }
  ],
  "morse-code": [
    "Morse Code Translator",
    "Text to Morse and back",
    "Translate text into International Morse code and decode Morse back to text, including the Turkish letters Ç, Ğ, İ, Ö, Ş and Ü.",
    ["morse code", "morse translator", "morse decoder"],
    DIRECTION_EN
  ],
  "reverse-lines": [
    "Reverse Lines",
    "Flip the order of lines",
    "Reverse the order of lines so the last one comes first. Handy for logs, lists and timelines.",
    ["reverse lines", "flip lines", "reverse list"]
  ],
  "remove-empty-lines": [
    "Remove Empty Lines",
    "Delete blank lines",
    "Remove empty lines from text, including lines that only contain spaces or tabs.",
    ["remove blank lines", "delete empty lines"],
    { ...METRICS_EN, whitespaceOnly: "Treat whitespace-only lines as empty" }
  ],
  "shuffle-lines": [
    "Shuffle Lines",
    "Randomize the order of lines",
    "Shuffle lines into a random order, for example to draw names or mix a list. Shuffle again as often as you like.",
    ["shuffle lines", "randomize list", "random order", "name picker"]
  ],
  "trim-whitespace": [
    "Trim Whitespace",
    "Remove spaces at line starts and ends",
    "Trim spaces and tabs from the start, the end or both sides of every line.",
    ["trim", "trim whitespace", "remove leading spaces", "remove trailing spaces"],
    { side: "Trim", "side:both": "Both sides", "side:start": "Start only", "side:end": "End only" }
  ],
  "remove-extra-spaces": [
    "Remove Extra Spaces",
    "Collapse runs of spaces into one",
    "Replace repeated spaces and tabs with a single space on every line and optionally trim the line ends.",
    ["remove extra spaces", "double spaces", "collapse whitespace"],
    { trimLines: "Trim each line" }
  ],
  "line-numbers": [
    "Line Numbers",
    "Add or remove line numbers",
    "Number every line with your own start value and separator, or strip existing numbers from a pasted list.",
    ["line numbers", "number lines", "add line numbers", "remove line numbers"],
    {
      action: "Action",
      "action:add": "Add numbers",
      "action:remove": "Remove numbers",
      start: "Start at",
      separator: "Separator",
      pad: "Align numbers"
    }
  ],
  uppercase: [
    "Uppercase Converter",
    "Convert text to capital letters",
    "Convert any text to uppercase, with Turkish rules so that i becomes İ and ı becomes I.",
    ["uppercase", "capital letters", "all caps", "to upper case"],
    TURKISH_EN
  ],
  lowercase: [
    "Lowercase Converter",
    "Convert text to small letters",
    "Convert any text to lowercase, with Turkish rules so that I becomes ı and İ becomes i.",
    ["lowercase", "small letters", "to lower case"],
    TURKISH_EN
  ],
  "title-case": [
    "Title Case Converter",
    "Capitalize every word",
    "Capitalize the first letter of every word for headings and titles, with Turkish letter rules when you need them.",
    ["title case", "capitalize words", "headline case"],
    TURKISH_EN
  ],
  "sentence-case": [
    "Sentence Case Converter",
    "Capitalize the first word of each sentence",
    "Turn shouty or messy text into sentence case: everything lowercase, then a capital letter at the start of each sentence.",
    ["sentence case", "fix caps lock", "capitalize sentences"],
    TURKISH_EN
  ],
  "camel-case": [
    "camelCase Converter",
    "userProfileSettings",
    "Convert words or phrases into camelCase identifiers for JavaScript, Java and JSON keys. Each line is converted on its own.",
    ["camelcase", "camel case", "variable name"],
    CODE_CASE_EN
  ],
  "pascal-case": [
    "PascalCase Converter",
    "UserProfileSettings",
    "Convert words or phrases into PascalCase names for classes, components and types. Each line is converted on its own.",
    ["pascalcase", "pascal case", "upper camel case"],
    CODE_CASE_EN
  ],
  "snake-case": [
    "snake_case Converter",
    "user_profile_settings",
    "Convert words or phrases into snake_case for Python, Ruby and database columns. Each line is converted on its own.",
    ["snake case", "snake_case", "underscore case"],
    CODE_CASE_EN
  ],
  "kebab-case": [
    "kebab-case Converter",
    "user-profile-settings",
    "Convert words or phrases into kebab-case for URLs, CSS classes and file names. Each line is converted on its own.",
    ["kebab case", "kebab-case", "dash case", "hyphen case"],
    CODE_CASE_EN
  ],
  "constant-case": [
    "Constant Case Converter",
    "USER_PROFILE_SETTINGS",
    "Convert words or phrases into constant case for environment variables and constants. Each line is converted on its own.",
    ["constant case", "screaming snake case", "env var name"],
    CODE_CASE_EN
  ],
  "dot-case": [
    "dot.case Converter",
    "user.profile.settings",
    "Convert words or phrases into dot.case for config keys and translation keys. Each line is converted on its own.",
    ["dot case", "dot notation"],
    CODE_CASE_EN
  ],
  "path-case": [
    "path/case Converter",
    "user/profile/settings",
    "Convert words or phrases into path/case for folders, routes and URLs. Each line is converted on its own.",
    ["path case", "slash case"],
    CODE_CASE_EN
  ],
  "strip-html-tags": [
    "Strip HTML Tags",
    "Plain text from HTML markup",
    "Remove HTML tags, scripts, styles and comments to get readable plain text, keeping paragraph breaks and decoding entities.",
    ["strip html", "remove html tags", "html to text"],
    { keepBreaks: "Keep line breaks", decode: "Decode entities like &amp;" }
  ],
  "smart-quotes": [
    "Smart Quotes to Straight",
    "Curly quotes and dashes to plain ASCII",
    "Replace curly quotes and apostrophes with straight ones, and optionally typographic dashes, ellipses and odd spaces too.",
    ["smart quotes", "curly quotes", "straight quotes"],
    { punctuation: "Also dashes, ellipses and spaces" }
  ],
  "whitespace-visualizer": [
    "Whitespace Visualizer",
    "Reveal tabs, NBSPs and hidden characters",
    "Show spaces, tabs, non-breaking spaces, zero-width characters and line ends as visible marks, with a count of each.",
    ["whitespace", "invisible characters", "zero width space", "nbsp"],
    { ...METRICS_EN, lineEnds: "Show line ends" }
  ],
  "text-redactor": [
    "Text Redactor",
    "Black out emails, phones and card numbers",
    "Hide personal data before you share text: email addresses, phone numbers, card numbers that pass the Luhn check, links and IP addresses.",
    ["redact", "redaction", "anonymize text", "hide personal data", "pii"],
    {
      ...METRICS_EN,
      emails: "Email addresses",
      phones: "Phone numbers",
      cards: "Card numbers",
      urls: "Links",
      ips: "IP addresses",
      style: "Style",
      "style:block": "Black bars",
      "style:label": "Labels like [EMAIL]"
    }
  ],
  "extract-urls": [
    "Extract URLs",
    "Pull every link out of text",
    "Find every http, https and www link in any text, cleaned of trailing punctuation and listed one per line.",
    ["extract urls", "link extractor", "find links"],
    { ...METRICS_EN, ...EXTRACT_EN }
  ],
  "extract-hashtags": [
    "Extract Hashtags",
    "Collect #hashtags from posts",
    "Collect every hashtag from captions, posts and comments, including hashtags with Turkish and other non-Latin letters.",
    ["extract hashtags", "hashtag finder"],
    { ...METRICS_EN, ...EXTRACT_EN }
  ],
  "extract-mentions": [
    "Extract Mentions",
    "Collect @mentions from posts",
    "Collect every @mention from posts and threads while ignoring email addresses.",
    ["extract mentions", "mentions", "usernames"],
    { ...METRICS_EN, ...EXTRACT_EN }
  ],
  "extract-numbers": [
    "Extract Numbers",
    "Pull every number out of text",
    "Find whole numbers, decimals and negative numbers in any text, in the order they appear or sorted.",
    ["extract numbers", "find numbers"],
    { ...METRICS_EN, ...EXTRACT_EN }
  ],
  "extract-phone-numbers": [
    "Extract Phone Numbers",
    "Find phone numbers in text",
    "Find phone numbers in many common formats, skip dates, and optionally normalize them to digits only.",
    ["extract phone numbers", "phone finder"],
    { ...METRICS_EN, ...EXTRACT_EN, normalize: "Digits only" }
  ],
  "character-counter": [
    "Character Counter",
    "Characters, bytes, letters and spaces",
    "Count characters with and without spaces, UTF-8 bytes, letters, digits and punctuation. Emoji count as a single character.",
    ["character count", "character counter", "letter count", "byte count"],
    METRICS_EN
  ],
  "reading-time": [
    "Reading Time Calculator",
    "Estimate reading and speaking time",
    "Estimate how long a text takes to read silently or to speak aloud, with adjustable words per minute.",
    ["reading time", "speaking time", "speech length"],
    { ...METRICS_EN, readingSpeed: "Reading speed (words per minute)", speakingSpeed: "Speaking speed (words per minute)" }
  ],
  "text-analyzer": [
    "Text Analyzer",
    "Words, sentences, averages and top words",
    "Get a full picture of a text: words, unique words, sentences, paragraphs, average lengths, reading time and the most used words.",
    ["text analysis", "text statistics", "word frequency"],
    METRICS_EN
  ],
  "sentence-counter": [
    "Sentence Counter",
    "Sentences, length and readability",
    "Count sentences, see average and extreme sentence lengths, and get a readability score: Flesch for English or Ateşman for Turkish.",
    ["sentence count", "readability", "flesch"],
    { ...METRICS_EN, formula: "Readability formula", "formula:flesch": "Flesch (English)", "formula:atesman": "Ateşman (Turkish)" }
  ],
  "paragraph-counter": [
    "Paragraph Counter",
    "Paragraphs and words per paragraph",
    "Count paragraphs and see how many words each one has, so walls of text are easy to spot.",
    ["paragraph count", "paragraph counter"],
    METRICS_EN
  ],
  "line-counter": [
    "Line Counter",
    "Lines, blank lines and the longest line",
    "Count total, blank and non-blank lines and find the longest line in characters.",
    ["line count", "count lines"],
    METRICS_EN
  ],
  "duplicate-word-finder": [
    "Duplicate Word Finder",
    'Overused words and doubles like "the the"',
    'Find the words you repeat most and accidental doubles such as "the the", so your writing reads cleaner.',
    ["duplicate words", "repeated words", "word repetition"],
    { ...METRICS_EN, minLength: "Minimum word length", ignoreCase: "Ignore case" }
  ],
  "repeated-phrase-finder": [
    "Repeated Phrase Finder",
    "Phrases you used more than once",
    "Find word sequences that appear more than once, to tighten copy and avoid repetition.",
    ["repeated phrases", "ngram", "phrase frequency"],
    { ...METRICS_EN, size: "Words per phrase", minCount: "Minimum repeats", ignoreCase: "Ignore case" }
  ],
  "bold-text-generator": [
    "Bold Text Generator",
    "Bold Unicode text for posts and bios",
    "Write in bold Unicode letters that keep their weight when pasted into social profiles, posts and chats.",
    ["bold text", "bold font", "bold letters"],
    STYLE_EN
  ],
  "italic-text-generator": [
    "Italic Text Generator",
    "Italic Unicode text that pastes anywhere",
    "Write in italic Unicode letters that keep their slant when pasted into social profiles, posts and chats.",
    ["italic text", "italic font", "slanted text"],
    STYLE_EN
  ],
  "cursive-text-generator": [
    "Cursive Text Generator",
    "Script and cursive Unicode letters",
    "Turn text into elegant script letters made of Unicode characters that paste anywhere.",
    ["cursive text", "script font", "calligraphy text"],
    STYLE_EN
  ],
  "strikethrough-text": [
    "Strikethrough Text",
    "Strike through text with combining marks",
    "Draw a line through every letter using Unicode combining marks, for jokes, edits and posts where formatting is not available.",
    ["strikethrough", "strike through text", "crossed out text"],
    STYLE_EN
  ],
  "upside-down-text": [
    "Upside Down Text",
    "Flip text upside down",
    "Flip text upside down and reverse it, so it reads correctly when the screen is turned around.",
    ["upside down text", "flip text", "reverse text"]
  ],
  "small-caps-text": [
    "Small Caps Text",
    "Small capital letters in Unicode",
    "Turn text into small capital letters built from Unicode characters that paste anywhere.",
    ["small caps", "small capitals", "tiny text"]
  ],
  "bubble-text": [
    "Bubble Text",
    "Circled and squared letters",
    "Put letters and digits inside circles or squares, light or dark, using Unicode characters.",
    ["bubble text", "circled letters", "squared letters"],
    STYLE_EN
  ],
  "fancy-to-plain-text": [
    "Fancy Text to Plain Text",
    "Turn styled Unicode back into normal letters",
    "Convert bold, italic, script, bubble, fullwidth and small caps Unicode text back into plain letters that search engines and screen readers understand.",
    ["plain text", "remove fancy font", "normalize unicode"]
  ],
  "hex-encoder": [
    "Hex Encoder",
    "Text to hexadecimal UTF-8 bytes",
    "Encode text as hexadecimal UTF-8 bytes separated by spaces or colons, or prefixed with 0x, in lower or upper case.",
    ["hex encode", "text to hex"],
    {
      separator: "Separator",
      "separator:space": "Space",
      "separator:none": "None",
      "separator:colon": "Colon",
      "separator:prefix": "0x prefix",
      uppercase: "Uppercase digits"
    }
  ],
  "hex-decoder": [
    "Hex Decoder",
    "Hexadecimal bytes back to text",
    "Decode hexadecimal UTF-8 bytes back to readable text. Spaces, colons and 0x prefixes are ignored.",
    ["hex decode", "hex to text"]
  ],
  "binary-converter": [
    "Text to Binary Converter",
    "Text to 8-bit binary and back",
    "Convert text into 8-bit binary UTF-8 bytes and decode binary back to text.",
    ["binary", "text to binary", "binary to text"],
    DIRECTION_EN
  ],
  "ascii-converter": [
    "Text to ASCII Codes",
    "Characters to decimal byte values and back",
    "Convert text into decimal byte values and decode lists of numbers back to text. Letters outside ASCII use their UTF-8 bytes.",
    ["ascii", "ascii codes", "text to decimal"],
    DIRECTION_EN
  ],
  "octal-converter": [
    "Text to Octal Converter",
    "Characters to octal byte values and back",
    "Convert text into octal UTF-8 byte values and decode octal back to text.",
    ["octal", "text to octal"],
    DIRECTION_EN
  ],
  "unicode-converter": [
    "Unicode Escape Converter",
    "Text to escape sequences and back",
    "Convert text into JavaScript, ES6, HTML or CSS Unicode escapes, and decode any of them back to text.",
    ["unicode escape", "unicode converter", "escape sequences"],
    {
      ...DIRECTION_EN,
      format: "Format",
      "format:js": "JavaScript (\\uXXXX)",
      "format:es6": "ES6 (\\u{...})",
      "format:html": "HTML (&#x...;)",
      "format:css": "CSS (\\...)",
      all: "Escape every character"
    }
  ],
  "code-point-converter": [
    "Unicode Code Points",
    "U+0041 notation for every character",
    "Show the U+ code point of every character, emoji included, and turn U+ or 0x lists back into text.",
    ["code point", "unicode code point", "u+"],
    DIRECTION_EN
  ],
  "base32-encoder": [
    "Base32 Encoder and Decoder",
    "RFC 4648 Base32, as used by 2FA secrets",
    "Encode text as RFC 4648 Base32 and decode Base32 back. Binary results such as TOTP secrets are shown as hex.",
    ["base32", "base32 encode", "base32 decode", "totp secret"],
    { ...METRICS_EN, ...DIRECTION_EN, padding: "Padding (=)" }
  ],
  rot13: [
    "ROT13 Cipher",
    "The classic letter rotation, plus ROT47",
    "Apply ROT13 to letters or ROT47 to all printable ASCII. Running it twice gives back the original text.",
    ["rot13", "rot47", "caesar cipher"],
    { variant: "Variant", "variant:rot13": "ROT13 (letters)", "variant:rot47": "ROT47 (ASCII)" }
  ],
  "html-entities": [
    "HTML Entity Encoder",
    "Escape text for safe HTML",
    "Escape &, <, >, quotes and optionally every non-ASCII character as HTML entities.",
    ["html entities", "html encode", "escape html"],
    { nonAscii: "Encode non-ASCII characters" }
  ],
  "html-decode": [
    "HTML Entity Decoder",
    "Turn &amp; and &#233; back into characters",
    "Decode named and numeric HTML entities such as &amp;, &quot;, &#233; and &#x1F600; back into characters.",
    ["html decode", "unescape html", "html entities"]
  ],
  "json-escape": [
    "JSON Escape",
    "Text to a JSON string literal",
    "Turn any text into a valid JSON string literal, escaping quotes, backslashes, tabs and new lines.",
    ["json escape", "json string", "escape quotes"],
    { quotes: "Wrap in quotes", asciiOnly: "Escape non-ASCII as \\uXXXX" }
  ],
  "json-unescape": [
    "JSON Unescape",
    "A JSON string literal back to text",
    "Turn a JSON string literal with escaped quotes, new lines and Unicode escapes back into plain text.",
    ["json unescape", "unescape string"]
  ],
  "unicode-inspector": [
    "Unicode Character Inspector",
    "Code point, bytes and type of each character",
    "Inspect every character: its code point, UTF-8 bytes and Unicode category. Hidden characters such as zero-width spaces become visible.",
    ["unicode inspector", "character info", "utf-8 bytes", "invisible characters"],
    {
      "col.char": "Character",
      "col.codePoint": "Code point",
      "col.utf8": "UTF-8 bytes",
      "col.category": "Category",
      "cat.L": "Letter",
      "cat.M": "Mark",
      "cat.N": "Number",
      "cat.P": "Punctuation",
      "cat.S": "Symbol",
      "cat.Z": "Separator",
      "cat.C": "Control or format"
    }
  ],
  "regex-escape": [
    "Regex Escape",
    "Escape text so it matches literally",
    "Escape regular expression special characters such as . * + ? ( ) [ ] so your text matches literally.",
    ["regex escape", "escape regex"],
    { slashes: "Escape slashes too" }
  ],
  "markdown-editor": [
    "Markdown Editor",
    "Write Markdown with a live preview",
    "Write Markdown and see a sanitized live preview as you type, then copy or download the HTML.",
    ["markdown editor", "markdown preview", "md editor"],
    MARKDOWN_BREAKS_EN
  ],
  "markdown-to-html": [
    "Markdown to HTML",
    "Clean, sanitized HTML from Markdown",
    "Convert GitHub-flavored Markdown into clean HTML, sanitized against scripts and unsafe attributes by default.",
    ["markdown to html", "md to html"],
    { sanitize: "Sanitize the HTML", ...MARKDOWN_BREAKS_EN }
  ],
  "html-to-markdown": [
    "HTML to Markdown",
    "Turn HTML into tidy Markdown",
    "Convert HTML into readable Markdown after sanitizing it, with your choice of heading, bullet and code block style.",
    ["html to markdown", "convert html"],
    {
      headingStyle: "Heading style",
      "headingStyle:atx": "Hash (#)",
      "headingStyle:setext": "Underlined",
      ...BULLET_EN,
      codeBlockStyle: "Code blocks",
      "codeBlockStyle:fenced": "Fenced (```)",
      "codeBlockStyle:indented": "Indented"
    }
  ],
  "markdown-toc": [
    "Markdown TOC Generator",
    "Table of contents with GitHub anchors",
    "Generate a table of contents from your Markdown headings, with GitHub-style anchor links ready for a README.",
    ["markdown toc", "table of contents", "readme toc"],
    { maxLevel: "Deepest heading level", skipH1: "Skip the H1 title", ordered: "Numbered list" }
  ],
  "markdown-link-extractor": [
    "Markdown Link Extractor",
    "Every link, image and reference",
    "List every link, image and reference definition in a Markdown document with its text and URL.",
    ["markdown links", "extract links", "readme links"],
    {
      unique: "Remove duplicates",
      "col.type": "Type",
      "col.text": "Text",
      "col.url": "URL",
      "type.link": "Link",
      "type.image": "Image",
      "type.reference": "Reference"
    }
  ],
  "markdown-formatter": [
    "Markdown Formatter",
    "Consistent headings, bullets and spacing",
    "Tidy Markdown: one bullet style, clean headings, single blank lines between blocks and no trailing spaces. Code blocks stay untouched.",
    ["markdown formatter", "format markdown", "markdown lint"],
    BULLET_EN
  ]
});

export const textPackTR = bundle({
  "word-counter": [
    "Kelime Sayacı",
    "Kelime, karakter ve okuma süresi",
    "Siz yazdıkça kelime, karakter, cümle ve paragraf sayısını görün; tahmini okuma süresi de hesaplansın. Hiçbir şey yüklenmez.",
    ["kelime sayacı", "kelime sayma", "karakter sayısı", "kaç kelime"],
    METRICS_TR
  ],
  "text-cleaner": [
    "Metin Temizleyici",
    "Dağınık metni tek seferde toparlayın",
    "Yapıştırdığınız metni tek geçişte temizleyin: satırları kırpın, fazla boşlukları birleştirin, boş ve tekrar eden satırları silin, görünmez karakterleri kaldırın, tırnakları düzeltin ya da HTML'i ayıklayın.",
    ["metin temizleme", "boşluk silme", "metin düzenleme"],
    {
      trimLines: "Satır başı ve sonunu kırp",
      collapseSpaces: "Fazla boşlukları birleştir",
      removeEmpty: "Boş satırları sil",
      removeInvisible: "Görünmez karakterleri kaldır",
      dedupe: "Tekrar eden satırları sil",
      straightQuotes: "Tırnak ve tireleri düzleştir",
      stripHtml: "HTML etiketlerini kaldır",
      sort: "Satırları sırala"
    }
  ],
  "find-replace": [
    "Bul ve Değiştir",
    "Düz metin ya da regex ile değiştirin",
    "Metindeki her eşleşmeyi düz metinle ya da düzenli ifadeyle değiştirin; büyük küçük harf ve tam kelime seçenekleriyle, değişiklik sayısını anında görün.",
    ["bul değiştir", "metin değiştir", "regex değiştir"],
    { ...METRICS_TR, find: "Aranan", replace: "Yerine", regex: "Düzenli ifade (regex)", caseSensitive: "Büyük küçük harfe duyarlı", wholeWord: "Yalnızca tam kelime" }
  ],
  "fancy-text-generator": [
    "Süslü Yazı Üretici",
    "Her yere yapışan 23 Unicode stili",
    "Düz metni kalın, italik, el yazısı, gotik, baloncuk, küçük büyük harf, ters ve daha fazla Unicode stiline çevirin; biyografide, gönderide ve sohbette görünümü korunur.",
    ["süslü yazı", "yazı stilleri", "instagram yazı tipi", "havalı yazı"],
    STYLES_TR
  ],
  "remove-duplicate-lines": [
    "Tekrar Eden Satırları Sil",
    "Her satırın ilk kopyası kalsın",
    "Tekrarlanan satırları silin; ilk geçen satır ve özgün sıra korunur. Büyük küçük harfin ve kenar boşluklarının sayılıp sayılmayacağını siz seçin.",
    ["tekrar eden satır", "mükerrer satır silme", "benzersiz satırlar"],
    { ...METRICS_TR, caseSensitive: "Büyük küçük harfe duyarlı", trim: "Kenar boşluklarını yok say" }
  ],
  "sort-lines": [
    "Satır Sıralayıcı",
    "Alfabetik, doğal ya da uzunluğa göre",
    "Satırları Türkçe dahil dil kurallarına uygun alfabetik sırayla, sayıları doğal sırayla ya da uzunluğa göre dizin; isterseniz tekrarları ve boş satırları da silin.",
    ["satır sıralama", "alfabetik sıralama", "liste sıralama"],
    {
      order: "Sıralama",
      "order:az": "A'dan Z'ye",
      "order:za": "Z'den A'ya",
      "order:natural": "Doğal (2, 10'dan önce)",
      "order:length": "Uzunluğa göre",
      caseSensitive: "Büyük küçük harfe duyarlı",
      unique: "Tekrarları kaldır",
      removeEmpty: "Boş satırları sil"
    }
  ],
  "extract-emails": [
    "E-posta Ayıklayıcı",
    "Metindeki bütün e-posta adresleri",
    "Herhangi bir metindeki bütün e-posta adreslerini bulun; isterseniz tekrarsız ve küçük harfle, her satırda bir adres olacak şekilde kopyalayın.",
    ["e-posta ayıklama", "mail adresi bulma", "e-posta listesi"],
    { ...METRICS_TR, ...EXTRACT_TR }
  ],
  "morse-code": [
    "Mors Alfabesi Çevirici",
    "Metinden Mors'a, Mors'tan metne",
    "Metni uluslararası Mors alfabesine çevirin, Mors kodunu yeniden metne dönüştürün. Ç, Ğ, İ, Ö, Ş ve Ü harfleri de desteklenir.",
    ["mors alfabesi", "mors çevirici", "mors kodu"],
    DIRECTION_TR
  ],
  "reverse-lines": [
    "Satırları Ters Çevir",
    "Satır sırasını tersine alın",
    "Satırların sırasını tersine çevirin, son satır en üste gelsin. Günlük kayıtları, listeler ve zaman çizelgeleri için kullanışlıdır.",
    ["satır ters çevirme", "listeyi ters çevir"]
  ],
  "remove-empty-lines": [
    "Boş Satırları Sil",
    "Metindeki boş satırları kaldırın",
    "Metindeki boş satırları, yalnızca boşluk ya da sekme içeren satırlarla birlikte silin.",
    ["boş satır silme", "boşlukları temizle"],
    { ...METRICS_TR, whitespaceOnly: "Yalnızca boşluk içeren satırlar da boş sayılsın" }
  ],
  "shuffle-lines": [
    "Satırları Karıştır",
    "Satır sırasını rastgele yapın",
    "Satırları rastgele sıraya koyun; kura çekmek ya da bir listeyi karıştırmak için. İstediğiniz kadar yeniden karıştırın.",
    ["satır karıştırma", "rastgele sıralama", "kura çekme", "isim çekme"]
  ],
  "trim-whitespace": [
    "Boşlukları Kırp",
    "Satır başı ve sonundaki boşlukları silin",
    "Her satırın başındaki, sonundaki ya da iki yanındaki boşluk ve sekmeleri silin.",
    ["boşluk kırpma", "trim", "baştaki boşluk"],
    { side: "Kırpılacak yer", "side:both": "İki yan", "side:start": "Yalnızca baş", "side:end": "Yalnızca son" }
  ],
  "remove-extra-spaces": [
    "Fazla Boşlukları Sil",
    "Art arda boşlukları teke indirin",
    "Her satırdaki art arda boşluk ve sekmeleri tek boşluğa indirin; isterseniz satır sonlarını da kırpın.",
    ["fazla boşluk", "çift boşluk", "boşluk temizleme"],
    { trimLines: "Satır başı ve sonunu kırp" }
  ],
  "line-numbers": [
    "Satır Numaralandırıcı",
    "Satır numarası ekleyin ya da silin",
    "Her satırı istediğiniz başlangıç değeri ve ayırıcıyla numaralandırın ya da yapıştırdığınız listedeki numaraları temizleyin.",
    ["satır numarası", "numaralandırma", "numara silme"],
    {
      action: "İşlem",
      "action:add": "Numara ekle",
      "action:remove": "Numaraları sil",
      start: "Başlangıç",
      separator: "Ayırıcı",
      pad: "Numaraları hizala"
    }
  ],
  uppercase: [
    "Büyük Harfe Çevirici",
    "Metni büyük harflere çevirin",
    "Her metni büyük harfe çevirin; Türkçe kurallarla i harfi İ, ı harfi I olur.",
    ["büyük harf", "büyük harfe çevirme", "caps lock"],
    TURKISH_TR
  ],
  lowercase: [
    "Küçük Harfe Çevirici",
    "Metni küçük harflere çevirin",
    "Her metni küçük harfe çevirin; Türkçe kurallarla I harfi ı, İ harfi i olur.",
    ["küçük harf", "küçük harfe çevirme"],
    TURKISH_TR
  ],
  "title-case": [
    "Başlık Biçimine Çevirici",
    "Her kelimenin ilk harfi büyük",
    "Başlıklar için her kelimenin ilk harfini büyük yapın; gerektiğinde Türkçe harf kuralları da uygulanır.",
    ["baş harfleri büyük", "başlık biçimi", "title case"],
    TURKISH_TR
  ],
  "sentence-case": [
    "Cümle Biçimine Çevirici",
    "Her cümle büyük harfle başlasın",
    "Bağıran ya da karışık yazılmış metni cümle biçimine getirin: her şey küçük harf olur, her cümle büyük harfle başlar.",
    ["cümle düzeni", "caps lock düzeltme", "cümle büyük harf"],
    TURKISH_TR
  ],
  "camel-case": [
    "camelCase Dönüştürücü",
    "kullaniciProfilAyarlari",
    "Kelime ya da ifadeleri JavaScript, Java ve JSON anahtarları için camelCase adlara çevirin. Her satır ayrı dönüştürülür.",
    ["camelcase", "camel case", "değişken adı"],
    CODE_CASE_TR
  ],
  "pascal-case": [
    "PascalCase Dönüştürücü",
    "KullaniciProfilAyarlari",
    "Kelime ya da ifadeleri sınıf, bileşen ve tip adları için PascalCase biçimine çevirin. Her satır ayrı dönüştürülür.",
    ["pascalcase", "pascal case", "sınıf adı"],
    CODE_CASE_TR
  ],
  "snake-case": [
    "snake_case Dönüştürücü",
    "kullanici_profil_ayarlari",
    "Kelime ya da ifadeleri Python, Ruby ve veritabanı sütunları için snake_case biçimine çevirin. Her satır ayrı dönüştürülür.",
    ["snake case", "alt çizgi", "sütun adı"],
    CODE_CASE_TR
  ],
  "kebab-case": [
    "kebab-case Dönüştürücü",
    "kullanici-profil-ayarlari",
    "Kelime ya da ifadeleri URL, CSS sınıfı ve dosya adları için kebab-case biçimine çevirin. Her satır ayrı dönüştürülür.",
    ["kebab case", "tireli yazım", "url adı"],
    CODE_CASE_TR
  ],
  "constant-case": [
    "Sabit Adı Dönüştürücü",
    "KULLANICI_PROFIL_AYARLARI",
    "Kelime ya da ifadeleri ortam değişkenleri ve sabitler için büyük harfli, alt çizgili biçime çevirin. Her satır ayrı dönüştürülür.",
    ["constant case", "sabit adı", "ortam değişkeni"],
    CODE_CASE_TR
  ],
  "dot-case": [
    "dot.case Dönüştürücü",
    "kullanici.profil.ayarlari",
    "Kelime ya da ifadeleri yapılandırma ve çeviri anahtarları için noktalı biçime çevirin. Her satır ayrı dönüştürülür.",
    ["dot case", "noktalı yazım", "çeviri anahtarı"],
    CODE_CASE_TR
  ],
  "path-case": [
    "path/case Dönüştürücü",
    "kullanici/profil/ayarlari",
    "Kelime ya da ifadeleri klasör, rota ve URL yolları için eğik çizgili biçime çevirin. Her satır ayrı dönüştürülür.",
    ["path case", "yol adı", "eğik çizgi"],
    CODE_CASE_TR
  ],
  "strip-html-tags": [
    "HTML Etiketlerini Temizle",
    "HTML'den düz metin",
    "HTML etiketlerini, betikleri, stilleri ve yorumları kaldırıp okunur düz metin elde edin; paragraf araları korunur, &amp; gibi karakter kodları çözülür.",
    ["html temizleme", "html etiketi silme", "html'den metne"],
    { keepBreaks: "Satır aralarını koru", decode: "Karakter kodlarını çöz (&amp;)" }
  ],
  "smart-quotes": [
    "Kıvrık Tırnakları Düzleştir",
    "Kıvrık tırnak ve tireleri düz ASCII yapın",
    "Kıvrık tırnak ve kesme işaretlerini düz olanlarla değiştirin; isterseniz tipografik tireleri, üç noktayı ve farklı boşlukları da sadeleştirin.",
    ["kıvrık tırnak", "akıllı tırnak", "düz tırnak"],
    { punctuation: "Tire, üç nokta ve boşlukları da sadeleştir" }
  ],
  "whitespace-visualizer": [
    "Görünmez Karakter Gösterici",
    "Sekmeleri, NBSP'leri ve gizli karakterleri görün",
    "Boşlukları, sekmeleri, bölünmez boşlukları, sıfır genişlikli karakterleri ve satır sonlarını görünür işaretlerle gösterin; her birinin sayısını da görün.",
    ["görünmez karakter", "boşluk gösterme", "sıfır genişlikli boşluk"],
    { ...METRICS_TR, lineEnds: "Satır sonlarını göster" }
  ],
  "text-redactor": [
    "Kişisel Veri Karartıcı",
    "E-posta, telefon ve kart numaralarını gizleyin",
    "Metni paylaşmadan önce kişisel verileri gizleyin: e-posta adresleri, telefon numaraları, Luhn kontrolünden geçen kart numaraları, bağlantılar ve IP adresleri.",
    ["kişisel veri gizleme", "karartma", "anonimleştirme", "kvkk"],
    {
      ...METRICS_TR,
      emails: "E-posta adresleri",
      phones: "Telefon numaraları",
      cards: "Kart numaraları",
      urls: "Bağlantılar",
      ips: "IP adresleri",
      style: "Gösterim",
      "style:block": "Siyah bant",
      "style:label": "[EMAIL] gibi etiketler"
    }
  ],
  "extract-urls": [
    "Bağlantı Ayıklayıcı",
    "Metindeki bütün bağlantılar",
    "Metindeki bütün http, https ve www bağlantılarını bulun; sondaki noktalama temizlenir, her satırda bir bağlantı listelenir.",
    ["bağlantı ayıklama", "link bulma", "url listesi"],
    { ...METRICS_TR, ...EXTRACT_TR }
  ],
  "extract-hashtags": [
    "Hashtag Ayıklayıcı",
    "Gönderilerdeki #etiketler",
    "Açıklama, gönderi ve yorumlardaki bütün hashtag'leri toplayın; Türkçe karakterli etiketler de bulunur.",
    ["hashtag ayıklama", "etiket bulma"],
    { ...METRICS_TR, ...EXTRACT_TR }
  ],
  "extract-mentions": [
    "Bahsetme Ayıklayıcı",
    "Gönderilerdeki @kullanıcı adları",
    "Gönderi ve yazışmalardaki bütün @bahsetmeleri toplayın; e-posta adresleri karışmaz.",
    ["bahsetme ayıklama", "kullanıcı adı bulma", "mention"],
    { ...METRICS_TR, ...EXTRACT_TR }
  ],
  "extract-numbers": [
    "Sayı Ayıklayıcı",
    "Metindeki bütün sayılar",
    "Metindeki tam sayıları, ondalıklı ve negatif sayıları geçtikleri sırayla ya da sıralanmış olarak bulun.",
    ["sayı ayıklama", "rakam bulma"],
    { ...METRICS_TR, ...EXTRACT_TR }
  ],
  "extract-phone-numbers": [
    "Telefon Numarası Ayıklayıcı",
    "Metindeki telefon numaraları",
    "Yaygın biçimlerdeki telefon numaralarını bulun, tarihleri atlayın; isterseniz yalnızca rakamlardan oluşacak şekilde sadeleştirin.",
    ["telefon numarası ayıklama", "numara bulma"],
    { ...METRICS_TR, ...EXTRACT_TR, normalize: "Yalnızca rakamlar" }
  ],
  "character-counter": [
    "Karakter Sayacı",
    "Karakter, bayt, harf ve boşluk",
    "Boşluklu ve boşluksuz karakterleri, UTF-8 baytları, harfleri, rakamları ve noktalamayı sayın. Emojiler tek karakter sayılır.",
    ["karakter sayacı", "karakter sayısı", "harf sayısı", "bayt sayısı"],
    METRICS_TR
  ],
  "reading-time": [
    "Okuma Süresi Hesaplayıcı",
    "Okuma ve konuşma süresini tahmin edin",
    "Bir metnin sessiz okunmasının ya da sesli anlatılmasının ne kadar süreceğini, dakikadaki kelime hızını ayarlayarak tahmin edin.",
    ["okuma süresi", "konuşma süresi", "sunum süresi"],
    { ...METRICS_TR, readingSpeed: "Okuma hızı (kelime/dakika)", speakingSpeed: "Konuşma hızı (kelime/dakika)" }
  ],
  "text-analyzer": [
    "Metin Analizi",
    "Kelime, cümle, ortalamalar ve sık kelimeler",
    "Metnin tamamını görün: kelime ve farklı kelime sayısı, cümleler, paragraflar, ortalama uzunluklar, okuma süresi ve en sık kullanılan kelimeler.",
    ["metin analizi", "metin istatistiği", "kelime sıklığı"],
    METRICS_TR
  ],
  "sentence-counter": [
    "Cümle Sayacı",
    "Cümle sayısı, uzunluk ve okunabilirlik",
    "Cümleleri sayın, ortalama ve uç cümle uzunluklarını görün; Türkçe için Ateşman, İngilizce için Flesch okunabilirlik puanını alın.",
    ["cümle sayısı", "okunabilirlik", "ateşman"],
    { ...METRICS_TR, formula: "Okunabilirlik formülü", "formula:flesch": "Flesch (İngilizce)", "formula:atesman": "Ateşman (Türkçe)" }
  ],
  "paragraph-counter": [
    "Paragraf Sayacı",
    "Paragraflar ve paragraf başına kelime",
    "Paragrafları sayın ve her birinde kaç kelime olduğunu görün; uzun metin blokları hemen göze çarpsın.",
    ["paragraf sayısı", "paragraf sayacı"],
    METRICS_TR
  ],
  "line-counter": [
    "Satır Sayacı",
    "Satırlar, boş satırlar ve en uzun satır",
    "Toplam, boş ve dolu satırları sayın; en uzun satırı karakter olarak bulun.",
    ["satır sayısı", "satır sayma"],
    METRICS_TR
  ],
  "duplicate-word-finder": [
    "Tekrarlanan Kelime Bulucu",
    'Sık kullanılan kelimeler ve "ve ve" gibi ikilemeler',
    'En çok tekrarladığınız kelimeleri ve "ve ve" gibi yanlışlıkla ikilenen kelimeleri bulun, metniniz daha temiz okunsun.',
    ["tekrar eden kelime", "kelime tekrarı", "ikilenen kelime"],
    { ...METRICS_TR, minLength: "En kısa kelime uzunluğu", ignoreCase: "Büyük küçük harfi yok say" }
  ],
  "repeated-phrase-finder": [
    "Tekrarlanan İfade Bulucu",
    "Birden çok kez kullandığınız ifadeler",
    "Metinde birden fazla geçen kelime gruplarını bulun; tekrarı azaltıp anlatımı sıkılaştırın.",
    ["tekrarlanan ifade", "kelime grubu", "ifade sıklığı"],
    { ...METRICS_TR, size: "İfadedeki kelime sayısı", minCount: "En az tekrar", ignoreCase: "Büyük küçük harfi yok say" }
  ],
  "bold-text-generator": [
    "Kalın Yazı Üretici",
    "Gönderi ve biyografi için kalın Unicode yazı",
    "Sosyal profillere, gönderilere ve sohbetlere yapıştırıldığında kalınlığını koruyan Unicode harflerle yazın.",
    ["kalın yazı", "kalın yazı tipi", "bold yazı"],
    STYLE_TR
  ],
  "italic-text-generator": [
    "İtalik Yazı Üretici",
    "Her yere yapışan italik Unicode yazı",
    "Sosyal profillere, gönderilere ve sohbetlere yapıştırıldığında eğimini koruyan Unicode harflerle yazın.",
    ["italik yazı", "eğik yazı", "italik yazı tipi"],
    STYLE_TR
  ],
  "cursive-text-generator": [
    "El Yazısı Üretici",
    "El yazısı ve kaligrafik Unicode harfler",
    "Metni her yere yapışan, Unicode karakterlerden oluşan zarif el yazısı harflere çevirin.",
    ["el yazısı", "kaligrafi yazı", "süslü harf"],
    STYLE_TR
  ],
  "strikethrough-text": [
    "Üstü Çizili Yazı",
    "Birleşik işaretlerle üstü çizili metin",
    "Biçimlendirme olmayan yerlerde şaka, düzeltme ve gönderiler için her harfin üstünü Unicode birleşik işaretleriyle çizin.",
    ["üstü çizili", "üstü çizili yazı", "çizik yazı"],
    STYLE_TR
  ],
  "upside-down-text": [
    "Ters Yazı",
    "Metni baş aşağı çevirin",
    "Metni baş aşağı çevirip tersine dizin; ekran döndürüldüğünde doğru okunsun.",
    ["ters yazı", "baş aşağı yazı", "yazıyı ters çevir"]
  ],
  "small-caps-text": [
    "Küçük Büyük Harf Yazı",
    "Unicode küçük büyük harfler",
    "Metni her yere yapışan, Unicode karakterlerden oluşan küçük büyük harflere çevirin.",
    ["küçük büyük harf", "small caps", "minik yazı"]
  ],
  "bubble-text": [
    "Baloncuk Yazı",
    "Daire ve kare içinde harfler",
    "Harf ve rakamları Unicode karakterlerle açık ya da koyu daire ve karelerin içine yerleştirin.",
    ["baloncuk yazı", "daire içinde harf", "kare içinde harf"],
    STYLE_TR
  ],
  "fancy-to-plain-text": [
    "Süslü Yazıyı Düz Metne Çevir",
    "Stilli Unicode'u normal harflere çevirin",
    "Kalın, italik, el yazısı, baloncuk, geniş ve küçük büyük harfli Unicode metni arama motorlarının ve ekran okuyucuların anladığı düz harflere çevirin.",
    ["düz metin", "süslü yazıyı temizle", "unicode sadeleştirme"]
  ],
  "hex-encoder": [
    "Hex Kodlayıcı",
    "Metinden onaltılık UTF-8 baytlarına",
    "Metni boşluk ya da iki nokta ile ayrılmış veya 0x önekli onaltılık UTF-8 baytlarına, küçük ya da büyük harfle çevirin.",
    ["hex kodlama", "metinden hex'e", "onaltılık"],
    {
      separator: "Ayırıcı",
      "separator:space": "Boşluk",
      "separator:none": "Yok",
      "separator:colon": "İki nokta",
      "separator:prefix": "0x öneki",
      uppercase: "Büyük harfli rakamlar"
    }
  ],
  "hex-decoder": [
    "Hex Çözücü",
    "Onaltılık baytlardan metne",
    "Onaltılık UTF-8 baytlarını okunur metne çevirin. Boşluk, iki nokta ve 0x önekleri yok sayılır.",
    ["hex çözme", "hex'ten metne"]
  ],
  "binary-converter": [
    "Metin İkili Sayı Çevirici",
    "Metinden 8 bitlik ikiliye ve geri",
    "Metni 8 bitlik ikili UTF-8 baytlarına çevirin, ikili sayıları yeniden metne dönüştürün.",
    ["ikili sayı", "binary", "metinden ikiliye"],
    DIRECTION_TR
  ],
  "ascii-converter": [
    "Metin ASCII Kodu Çevirici",
    "Karakterlerden ondalık bayt değerlerine ve geri",
    "Metni ondalık bayt değerlerine çevirin, sayı listelerini yeniden metne dönüştürün. ASCII dışındaki harfler UTF-8 baytlarıyla gösterilir.",
    ["ascii kodu", "ascii tablosu", "metinden sayıya"],
    DIRECTION_TR
  ],
  "octal-converter": [
    "Metin Sekizlik Sayı Çevirici",
    "Karakterlerden sekizlik bayt değerlerine ve geri",
    "Metni sekizlik UTF-8 bayt değerlerine çevirin, sekizlik sayıları yeniden metne dönüştürün.",
    ["sekizlik", "octal", "metinden sekizliğe"],
    DIRECTION_TR
  ],
  "unicode-converter": [
    "Unicode Kaçış Dönüştürücü",
    "Metinden kaçış dizilerine ve geri",
    "Metni JavaScript, ES6, HTML ya da CSS Unicode kaçış dizilerine çevirin, bunların hepsini yeniden metne dönüştürün.",
    ["unicode kaçış", "unicode dönüştürücü", "kaçış dizisi"],
    {
      ...DIRECTION_TR,
      format: "Biçim",
      "format:js": "JavaScript (\\uXXXX)",
      "format:es6": "ES6 (\\u{...})",
      "format:html": "HTML (&#x...;)",
      "format:css": "CSS (\\...)",
      all: "Her karakteri dönüştür"
    }
  ],
  "code-point-converter": [
    "Unicode Kod Noktaları",
    "Her karakter için U+0041 gösterimi",
    "Emojiler dahil her karakterin U+ kod noktasını görün, U+ ya da 0x listelerini yeniden metne çevirin.",
    ["kod noktası", "unicode kod noktası", "u+"],
    DIRECTION_TR
  ],
  "base32-encoder": [
    "Base32 Kodlayıcı ve Çözücü",
    "2FA anahtarlarındaki RFC 4648 Base32",
    "Metni RFC 4648 Base32 ile kodlayın ve Base32'yi çözün. TOTP anahtarları gibi ikili sonuçlar hex olarak gösterilir.",
    ["base32", "base32 kodlama", "base32 çözme", "totp anahtarı"],
    { ...METRICS_TR, ...DIRECTION_TR, padding: "Dolgu (=)" }
  ],
  rot13: [
    "ROT13 Şifreleme",
    "Klasik harf kaydırma, ROT47 ile birlikte",
    "Harflere ROT13, yazdırılabilir bütün ASCII karakterlere ROT47 uygulayın. İki kez uygulamak özgün metni geri verir.",
    ["rot13", "rot47", "sezar şifresi"],
    { variant: "Tür", "variant:rot13": "ROT13 (harfler)", "variant:rot47": "ROT47 (ASCII)" }
  ],
  "html-entities": [
    "HTML Karakter Kodlayıcı",
    "Metni HTML için güvenli hale getirin",
    "&, <, > ve tırnakları, isterseniz ASCII dışındaki her karakteri HTML karakter kodlarına çevirin.",
    ["html entity", "html kodlama", "html kaçış"],
    { nonAscii: "ASCII dışı karakterleri de kodla" }
  ],
  "html-decode": [
    "HTML Karakter Çözücü",
    "&amp; ve &#233; kodlarını karaktere çevirin",
    "&amp;, &quot;, &#233; ve &#x1F600; gibi adlı ve sayısal HTML karakter kodlarını yeniden karaktere çevirin.",
    ["html çözme", "html entity çözme", "karakter kodu"]
  ],
  "json-escape": [
    "JSON Kaçış Dönüştürücü",
    "Metinden JSON metin değerine",
    "Herhangi bir metni tırnak, ters eğik çizgi, sekme ve satır sonlarını kaçışlayarak geçerli bir JSON metin değerine çevirin.",
    ["json kaçış", "json string", "tırnak kaçış"],
    { quotes: "Tırnak içine al", asciiOnly: "ASCII dışını \\uXXXX yap" }
  ],
  "json-unescape": [
    "JSON Kaçış Çözücü",
    "JSON metin değerinden düz metne",
    "Kaçışlanmış tırnak, satır sonu ve Unicode kodları içeren bir JSON metin değerini düz metne çevirin.",
    ["json kaçış çözme", "string çözme"]
  ],
  "unicode-inspector": [
    "Unicode Karakter İnceleyici",
    "Her karakterin kod noktası, baytları ve türü",
    "Her karakteri inceleyin: kod noktası, UTF-8 baytları ve Unicode kategorisi. Sıfır genişlikli boşluk gibi gizli karakterler görünür olur.",
    ["unicode inceleme", "karakter bilgisi", "utf-8 bayt", "görünmez karakter"],
    {
      "col.char": "Karakter",
      "col.codePoint": "Kod noktası",
      "col.utf8": "UTF-8 baytları",
      "col.category": "Kategori",
      "cat.L": "Harf",
      "cat.M": "İşaret",
      "cat.N": "Sayı",
      "cat.P": "Noktalama",
      "cat.S": "Simge",
      "cat.Z": "Ayırıcı",
      "cat.C": "Denetim ya da biçim"
    }
  ],
  "regex-escape": [
    "Regex Kaçış Aracı",
    "Metin olduğu gibi eşleşsin",
    "Metninizin olduğu gibi eşleşmesi için . * + ? ( ) [ ] gibi düzenli ifade özel karakterlerini kaçışlayın.",
    ["regex kaçış", "düzenli ifade kaçış"],
    { slashes: "Eğik çizgileri de kaçışla" }
  ],
  "markdown-editor": [
    "Markdown Düzenleyici",
    "Canlı önizlemeli Markdown",
    "Markdown yazın, siz yazarken güvenli hale getirilmiş canlı önizlemeyi görün; sonra HTML'i kopyalayın ya da indirin.",
    ["markdown düzenleyici", "markdown önizleme", "md düzenleyici"],
    MARKDOWN_BREAKS_TR
  ],
  "markdown-to-html": [
    "Markdown'dan HTML'e",
    "Markdown'dan temiz ve güvenli HTML",
    "GitHub tarzı Markdown'ı temiz HTML'e çevirin; betikler ve güvensiz öznitelikler varsayılan olarak temizlenir.",
    ["markdown html", "md html", "markdown dönüştürme"],
    { sanitize: "HTML'i güvenli hale getir", ...MARKDOWN_BREAKS_TR }
  ],
  "html-to-markdown": [
    "HTML'den Markdown'a",
    "HTML'i düzenli Markdown'a çevirin",
    "HTML'i önce güvenli hale getirip okunur Markdown'a çevirin; başlık, madde ve kod bloğu stilini siz seçin.",
    ["html markdown", "html dönüştürme"],
    {
      headingStyle: "Başlık stili",
      "headingStyle:atx": "Diyez (#)",
      "headingStyle:setext": "Altı çizili",
      ...BULLET_TR,
      codeBlockStyle: "Kod blokları",
      "codeBlockStyle:fenced": "Çitli (```)",
      "codeBlockStyle:indented": "Girintili"
    }
  ],
  "markdown-toc": [
    "Markdown İçindekiler Üretici",
    "GitHub bağlantılı içindekiler tablosu",
    "Markdown başlıklarınızdan GitHub tarzı bağlantılarla, README'ye hazır bir içindekiler tablosu üretin.",
    ["markdown içindekiler", "içindekiler tablosu", "readme"],
    { maxLevel: "En derin başlık düzeyi", skipH1: "H1 başlığını atla", ordered: "Numaralı liste" }
  ],
  "markdown-link-extractor": [
    "Markdown Bağlantı Ayıklayıcı",
    "Her bağlantı, görsel ve referans",
    "Bir Markdown belgesindeki bütün bağlantıları, görselleri ve referans tanımlarını metni ve adresiyle listeleyin.",
    ["markdown bağlantı", "bağlantı ayıklama", "readme bağlantıları"],
    {
      unique: "Tekrarları kaldır",
      "col.type": "Tür",
      "col.text": "Metin",
      "col.url": "Adres",
      "type.link": "Bağlantı",
      "type.image": "Görsel",
      "type.reference": "Referans"
    }
  ],
  "markdown-formatter": [
    "Markdown Biçimlendirici",
    "Tutarlı başlık, madde ve boşluklar",
    "Markdown'ı toparlayın: tek madde stili, temiz başlıklar, bloklar arasında tek boş satır ve satır sonunda boşluk yok. Kod blokları olduğu gibi kalır.",
    ["markdown biçimlendirme", "markdown düzenleme", "markdown lint"],
    BULLET_TR
  ]
});
