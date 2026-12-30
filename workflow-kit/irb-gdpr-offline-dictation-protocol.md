# Offline HIPAA & GDPR Interview Transcription and Dictation Workflow Protocol (2027)

**Maintainer:** Yap (O-mega Enterprise, Inc.) - https://yapapp.cc
**Target workflows:** Qualitative health research, clinical/therapy SOAP notes, legal discovery & client memos, investigative journalism source interviews, academic manuscript drafting, and RSI/accessibility hands-free writing.
**License:** CC0 1.0 Universal (protocol and starter vocabulary JSON); MIT (LibreOffice Writer companion `.oxt`).

## Why Zero-Cloud Local Processing Matters for IRB, HIPAA, and GDPR
Standard cloud dictation and SaaS transcription services upload raw voice recordings to remote vendor servers. Under university IRB protocols, HIPAA Privacy Rule (45 CFR Part 164), GDPR Art. 9 (special-category health/biometric data), and attorney-client privilege or journalistic source protection, third-party audio upload triggers Business Associate Agreements (BAAs), Data Processing Agreements (DPAs), cross-border transfer assessments, and data-breach exposure.

When speech recognition runs 100% on-device using local Whisper/Parakeet models, **raw audio never leaves the workstation or browser sandbox**:
- **Zero audio egress:** Dictation and file transcription work with Wi-Fi and Ethernet completely disconnected (air-gapped verification supported).
- **Zero vendor retention or model training:** No cloud transcript database, no audio logs, no human review pipeline.
- **Zero recurring cloud per-minute metering:** Flat predictable tooling across Mac, Windows, Linux (browser-local), iOS, and Android.

## Recommended 3-Step Local Workflow

### Step 1: Load Domain Terminology Locally (Custom Words)
Import `clinical-legal-research-custom-words-2027.json` into Yap's local `custom-words.json` (stored locally on disk with `0600` permissions; never synced to third-party servers) so domain terms, drug names, IRB acronyms, legal Latin, and participant-safe methodology terms spell accurately offline on the first pass.

### Step 2: Dictate Notes & Manuscripts Directly Into Any Local Editor
Use Yap desktop on macOS (Apple Silicon / Intel) or Windows (x64 / ARM64) with a single hold-to-talk hotkey (`https://yapapp.cc/download?utm_source=osf&utm_medium=protocol&utm_campaign=jan2_research_workflow`):
- Works natively inside **LibreOffice Writer** (pair with the MIT-licensed `yap-libreoffice-1.0.1.oxt` companion included in this repository to insert your last local dictation or sync highlighted document terms to Custom Words), **Obsidian**, **Zotero**, **ONLYOFFICE**, **Scrivener**, **Microsoft Word**, **Logseq**, **Joplin**, and local EHR/case-management forms.
- Includes **3 full free days unlimited** on Mac and Windows to verify accuracy and air-gapped operation on your own hardware before purchasing.

### Step 3: Transcribe Recorded Interviews Locally in the Browser (No Upload)
For recorded `.mp3`, `.wav`, `.m4a`, `.ogg`, or `.webm` interviews (including on Linux or locked-down institutional machines where desktop installs require IT approval):
1. Open `https://yapapp.cc/audio-to-text?utm_source=osf&utm_medium=protocol&utm_campaign=jan2_research_workflow` in Chrome, Edge, or Firefox.
2. Let the local WebAssembly/WebGPU speech model cache once in the browser.
3. Disconnect from the network if required by your IRB/DPIA protocol, drop the interview file, and export clean plain-text, Markdown, or timestamped transcripts locally.

## Verification Checklist for IRB / DPIA Documentation
- [ ] Confirm offline execution by disabling Wi-Fi/Ethernet after local model download and running a test dictation + test audio transcription.
- [ ] Confirm local storage paths (`history.sqlite` and `custom-words.json` reside strictly in the user's local OS profile directory).
- [ ] Confirm de-identification workflow: review exported transcripts locally before moving de-identified excerpts to coding tools (NVivo, ATLAS.ti, MAXQDA, RQDA, Obsidian, Zotero).

## Links & Companions
- Researcher workflow guide: https://yapapp.cc/researchers?utm_source=osf&utm_medium=protocol&utm_campaign=jan2_research_workflow
- Security & zero-cloud architecture: https://yapapp.cc/security?utm_source=osf&utm_medium=protocol&utm_campaign=jan2_research_workflow
- Free browser-local audio transcriber: https://yapapp.cc/audio-to-text?utm_source=osf&utm_medium=protocol&utm_campaign=jan2_research_workflow
- LibreOffice Writer MIT companion: https://yapapp.cc/libreoffice?utm_source=osf&utm_medium=protocol&utm_campaign=jan2_research_workflow
- Desktop download (Mac & Windows): https://yapapp.cc/download?utm_source=osf&utm_medium=protocol&utm_campaign=jan2_research_workflow
