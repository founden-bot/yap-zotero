# Local dictation for research notes and peer reviews

**Maintainer:** Yap (O-mega Enterprise, Inc.) - https://yapapp.cc
**Target workflows:** Qualitative health research, clinical/therapy SOAP notes, legal discovery & client memos, investigative journalism source interviews, academic manuscript drafting, and RSI/accessibility hands-free writing.
**License:** CC0 1.0 Universal (protocol and starter vocabulary JSON); MIT (LibreOffice Writer companion `.oxt`).

## Test with two drafts

You can do this with a keyboard. For speech, [set up the desktop app](https://yapapp.cc/researchers?utm_source=zotero&utm_medium=readme&utm_campaign=peer-review#peer-review) on an Apple Silicon Mac or a Windows PC. Finish the speech model download while online. Start with invented details and follow your journal’s and institution’s rules for unpublished material.

1. [Save the blank peer review worksheet](https://github.com/founden-bot/yap-zotero/releases/download/v1.0.3/peer-review.html) in a folder outside sync and open the HTML file in a browser. Check the browser's download destination, writing extensions and backup settings. Leave the manuscript out of the worksheet.
2. Disconnect Wi-Fi and Ethernet. Write a finding and a suggested revision in **For authors**. In **Editor only**, add a different sentence. To dictate, hold Fn on Mac or Ctrl + Win on Windows, speak and release. Wait for the text before switching fields.
3. Preview each draft and save both files. Use **Check saved file** to compare each file against the open draft. Select the other recipient’s file as a negative check. Two different drafts should give a mismatch. Read both files before sharing.
4. Before reconnecting, check the desktop app's History for saved text and audio, the downloaded files and any copies your editor or backup service will sync. Clearing a draft only clears that field.

**What this checks.** In [the Windows test](https://github.com/founden-bot/yap-checks/actions/runs/53109474328), version 0.7.94 typed the test recording into both fields with outgoing network access blocked for the app and Edge. The author-only marker stayed separate. A match establishes that the saved file contains exactly the draft you checked. It cannot tell you whether another program copied it or what will happen after reconnection.

The worksheet has no autosave or tracking. The direct desktop app recognizes speech locally. It uses the network for setup, access checks, updates and usage counts. Plan a connection for access checks at least every 24 hours. An offline test alone cannot establish that a workflow satisfies an institution's requirements.

## Working with research notes and recordings

### Step 1: Prepare vocabulary

Use the terms in [the example word list](./clinical-legal-research-custom-words-2027.json) as suggestions. Add relevant spellings to Words in the app. Keep participant names and identifying details out of shared dictionaries.

### Step 2: Choose a destination

Dictate into a local document. Verify where the editor keeps drafts, revisions and backups. An editor or a synced notes library can upload text independently of the speech recognizer. Test with an invented phrase before using real material.

### Step 3: Transcribe Recorded Interviews Locally in the Browser (No Upload)
For recorded `.mp3`, `.wav`, `.m4a`, `.ogg`, or `.webm` interviews (including on Linux or locked-down institutional machines where desktop installs require IT approval):
1. Open `https://yapapp.cc/audio-to-text?utm_source=zotero&utm_medium=protocol&utm_campaign=jan2_research_workflow` in Chrome, Edge, or Firefox.
2. Let the local WebAssembly/WebGPU speech model cache once in the browser.
3. Disconnect from the network if required by your IRB/DPIA protocol, drop the interview file, and export clean plain-text, Markdown, or timestamped transcripts locally.

## What to record for your own review
- [ ] Confirm offline execution by disabling Wi-Fi/Ethernet after local model download and running a test dictation + test audio transcription.
- [ ] Record the app version, recognition settings, destination folder, local History settings and any backup or sync service.
- [ ] Confirm de-identification workflow: review exported transcripts locally before moving de-identified excerpts to coding tools (NVivo, ATLAS.ti, MAXQDA, RQDA, Obsidian, Zotero).

## Links & Companions
- Researcher workflow guide: https://yapapp.cc/researchers?utm_source=zotero&utm_medium=protocol&utm_campaign=jan2_research_workflow
- Desktop data handling: https://yapapp.cc/security?utm_source=zotero&utm_medium=protocol&utm_campaign=jan2_research_workflow
- Free browser-local audio transcriber: https://yapapp.cc/audio-to-text?utm_source=zotero&utm_medium=protocol&utm_campaign=jan2_research_workflow
- LibreOffice Writer MIT companion: https://yapapp.cc/libreoffice?utm_source=zotero&utm_medium=protocol&utm_campaign=jan2_research_workflow
- Desktop download (Mac & Windows): https://yapapp.cc/download?utm_source=zotero&utm_medium=protocol&utm_campaign=jan2_research_workflow
