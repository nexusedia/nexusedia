# Nexusedia Official Numbered Tool Catalog

This is the ONLY approved tool catalog for Nexusedia: 175 tools, numbered
1 to 175. Numbers are permanent and never change. Future tools start at
176. Do not add, remove, rename, or renumber anything without explicit
approval. All future prompts refer to this file.

## Absolute rules for every tool

- Written from scratch with original code and established open-source
  libraries only (check each license, MIT/Apache/BSD preferred, avoid
  AGPL/GPL).
- No AI, no machine-learning models, no AI APIs, no AI
  files/folders/features, no paid services, no API keys, no external APIs
  of any kind.
- Browser-side processing wherever possible. Real processing only: no
  fake progress, results, or downloads.
- Conventional open-source OCR (tesseract.js) is allowed for the OCR
  category; show its real quality limits on the tool page.

## Run types

- **B** = browser, free library, build normally.
- **C** = verify a free, reliable, license-safe browser method first; if
  none exists, mark BLOCKED and report.
- **S** = needs a server or heavy engine; build last; stays "planned"
  until then.

## Naming rules

- Tool id = slug, lowercase kebab-case, globally unique. URL =
  `/tools/<slug>`.
- Display name: slug in Title Case, acronyms uppercase (PDF, DOCX, OCR,
  JSON...).
- Registry file: `src/registry/tools/<category>/<slug>.ts`, with a
  permanent `number` field (1-175).
- Tool logic: `src/tools/<category>/<slug>/` (`index.ts`, `process.ts`,
  `process.test.ts`)
- Tool UI component: `src/tools/<category>/<slug>/<SlugInPascalCase>.tsx`
- Category slugs exactly: `text`, `pdf`, `ocr`, `document`,
  `spreadsheet`, `image`, `powerpoint`, `archive`, `media`, `developer`,
  `utilities`.

## Catalog

### TEXT — 38 tools

1. `word-counter` [B]
2. `character-counter` [B]
3. `sentence-counter` [B]
4. `paragraph-counter` [B]
5. `line-counter` [B]
6. `letter-counter` [B]
7. `text-case-converter` [B]
8. `uppercase-converter` [B]
9. `lowercase-converter` [B]
10. `title-case-converter` [B]
11. `sentence-case-converter` [B]
12. `remove-extra-spaces` [B]
13. `remove-duplicate-lines` [B]
14. `remove-empty-lines` [B]
15. `sort-text-lines` [B]
16. `reverse-text` [B]
17. `reverse-words` [B]
18. `text-formatter` [B]
19. `text-cleaner` [B]
20. `text-to-slug` [B]
21. `slug-to-text` [B]
22. `find-and-replace` [B]
23. `text-compare` [B]
24. `duplicate-word-finder` [B]
25. `text-splitter` [B]
26. `text-joiner` [B]
27. `text-repeater` [B]
28. `text-trimmer` [B]
29. `url-encoder` [B]
30. `url-decoder` [B]
31. `html-entity-encoder` [B]
32. `html-entity-decoder` [B]
33. `base64-encoder` [B]
34. `base64-decoder` [B]
35. `binary-to-text` [B]
36. `text-to-binary` [B]
37. `morse-code-converter` [B]
38. `lorem-ipsum-generator` [B]

### PDF — 26 tools

39. `pdf-merger` [B]
40. `pdf-splitter` [B]
41. `pdf-to-jpg` [B]
42. `pdf-to-png` [B]
43. `jpg-to-pdf` [B]
44. `png-to-pdf` [B]
45. `pdf-reader` [B]
46. `pdf-page-organizer` [B]
47. `pdf-rotate` [B]
48. `pdf-crop` [B]
49. `pdf-delete-pages` [B]
50. `pdf-extract-pages` [B]
51. `pdf-add-pages` [B]
52. `pdf-watermark` [B]
53. `pdf-page-number` [B]
54. `pdf-sign` [B]
55. `pdf-metadata-editor` [B]
56. `pdf-header-footer` [B]
57. `pdf-booklet-maker` [B]
58. `pdf-form-filler` [B]
59. `pdf-compressor` [C]
60. `pdf-protect` [C]
61. `pdf-unlock` [C] (only when the user knows the password)
62. `pdf-compare` [C]
63. `pdf-flatten` [C]
64. `pdf-grayscale` [C]

### OCR — 10 tools

65. `image-to-text` [C]
66. `pdf-to-text` [C]
67. `scanned-pdf-ocr` [C]
68. `urdu-ocr` [C]
69. `arabic-ocr` [C]
70. `hindi-ocr` [C]
71. `multi-page-ocr` [C]
72. `ocr-to-word` [C]
73. `ocr-to-searchable-pdf` [C]
74. `ocr-text-export` [C]

### DOCUMENT — 19 tools

75. `docx-to-txt` [B]
76. `docx-to-html` [B]
77. `docx-to-markdown` [B]
78. `txt-to-docx` [B]
79. `html-to-docx` [B]
80. `markdown-to-docx` [B]
81. `document-page-counter` [B]
82. `document-word-counter` [B]
83. `document-metadata-viewer` [B]
84. `document-viewer` [B]
85. `document-merger` [C]
86. `document-splitter` [C]
87. `doc-to-docx` [S]
88. `docx-to-doc` [S]
89. `docx-to-pdf` [S]
90. `rtf-to-docx` [S]
91. `docx-to-rtf` [S]
92. `odt-to-docx` [S]
93. `docx-to-odt` [S]

### SPREADSHEET — 13 tools

94. `excel-to-csv` [B]
95. `csv-to-excel` [B]
96. `csv-to-json` [B]
97. `json-to-csv` [B]
98. `excel-merger` [B]
99. `excel-splitter` [B]
100. `excel-viewer` [B]
101. `csv-viewer` [B]
102. `csv-formatter` [B]
103. `csv-column-extractor` [B]
104. `duplicate-row-remover` [B]
105. `excel-sheet-name-checker` [B]
106. `excel-to-pdf` [S]

### IMAGE — 24 tools

107. `image-compressor` [B]
108. `image-resizer` [B]
109. `image-cropper` [B]
110. `image-rotator` [B]
111. `image-flipper` [B]
112. `image-converter` [B]
113. `jpg-to-png` [B]
114. `png-to-jpg` [B]
115. `jpg-to-webp` [B]
116. `webp-to-jpg` [B]
117. `png-to-webp` [B]
118. `webp-to-png` [B]
119. `image-to-pdf` [B]
120. `image-border-maker` [B]
121. `image-watermark` [B]
122. `image-metadata-viewer` [B]
123. `image-metadata-remover` [B]
124. `image-color-picker` [B]
125. `image-pixel-counter` [B]
126. `image-dimension-checker` [B]
127. `image-base64-converter` [B]
128. `svg-to-png` [B]
129. `png-to-ico` [B]
130. `image-format-detector` [B]

### POWERPOINT — 7 tools

131. `images-to-pptx` [B]
132. `ppt-metadata-viewer` [B]
133. `ppt-viewer` [C]
134. `pptx-to-images` [C]
135. `ppt-to-pptx` [S]
136. `pptx-to-ppt` [S]
137. `ppt-to-pdf` [S]

### ARCHIVE — 7 tools

138. `zip-creator` [B]
139. `zip-extractor` [B]
140. `file-compressor` [B]
141. `file-extension-checker` [B]
142. `file-mime-type-checker` [B]
143. `file-size-converter` [B]
144. `7z-extractor` [C]

### MEDIA — 11 tools

145. `mp3-converter` [C]
146. `wav-converter` [C]
147. `audio-compressor` [C]
148. `audio-cutter` [C]
149. `audio-merger` [C]
150. `mp4-converter` [C]
151. `video-compressor` [C]
152. `video-to-mp3` [C]
153. `video-cutter` [C]
154. `video-merger` [C]
155. `video-resizer` [C]

### DEVELOPER — 15 tools

156. `json-formatter` [B]
157. `json-validator` [B]
158. `xml-formatter` [B]
159. `xml-validator` [B]
160. `html-formatter` [B]
161. `html-minifier` [B]
162. `css-formatter` [B]
163. `css-minifier` [B]
164. `javascript-formatter` [B]
165. `javascript-minifier` [B]
166. `sql-formatter` [B]
167. `sql-minifier` [B]
168. `regex-tester` [B]
169. `uuid-generator` [B]
170. `hash-generator` [B]

### UTILITIES — 5 tools

171. `qr-code-generator` [B]
172. `barcode-generator` [B]
173. `password-generator` [B]
174. `percentage-calculator` [B]
175. `unit-converter` [B]

## Total

38 + 26 + 10 + 19 + 13 + 24 + 7 + 7 + 11 + 15 + 5 = **175 tools**

## Never build

handwriting-to-text, table-ocr, pdf-to-word, pdf-to-docx, pdf-to-excel,
pdf-to-powerpoint, pdf-to-ppt, pdf-editor, pdf-redaction, pdf-repair,
ppt-merger, ppt-splitter, rar-extractor, image-background-color-changer,
spreadsheet-formula-reference.

## Build order

1. text
2. developer + utilities
3. image
4. spreadsheet [B]
5. pdf [B]
6. document [B]
7. archive
8. ocr
9. powerpoint
10. media
11. all [S] tools last

Media: do not use the GPL ffmpeg core unless the owner approves. First
check license-safe browser-native options (Web Audio API, MediaRecorder,
WebCodecs); any media tool without a safe method stays BLOCKED.
