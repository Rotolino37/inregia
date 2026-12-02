## Installation

1. Download **InRegia-Setup** (the .exe file below) and run it.
2. Choose the folder (default: `C:\Program Files\InRegia`) and the components:
   - **LibreOffice conversion engine**: about 350 MB to download. If PowerPoint is installed on the PC, PowerPoint converts the slides; LibreOffice stays as a fallback.
   - **Background music**: 7 genres, over an hour each (Lofi Chill, Lounge, Ambient, Piano, Acoustic, Corporate, Cinematic), about 37 MB per genre.
3. The installer downloads everything, creates the desktop shortcut and the Start menu entry. Uninstall from Windows Settings > Apps.

If you have a beta: from beta 2 onwards just press "Update" in Settings > Updates; from beta 1, install over it. Your presentations and added music are kept.

## What's new in v2026.12.3

- **Screen selection**: the monitor numbers ("1 - Presenter", resolution) now appear in the bottom-left corner of each screen, like in Windows display settings, and no longer cover the selection dialog. After you pick the projector, no numbers are left on screen.
- **Swap presenter and projector**: new button (Ctrl+I) that swaps the two screens, even with the projector already open.
- **Music, Fade out**: the fade now falls evenly to the ear (the last part used to sound abrupt), the button shows "Fading out" with the remaining time, and when the fade ends the music stops and restarts from the beginning. Shortcut: F.
- **First-run guide**: the first time you open a presentation, a short guide shows the buttons for slides, video, music, laser and projector. Skip it with Esc and bring it back from F1 > Show the guide again.
- **macOS and Linux**: unsigned packages for Apple Silicon, Intel and Linux x64. They need LibreOffice installed separately. Less tested than the Windows version.

## What's new in v2026.12.2

- **Languages**: interface and installer in Italian, English, German, French and Spanish. It follows the Windows language (English if it is not one of these); change it in Settings > System > Language.
- **Music pauses during videos**: with "Lower the music during slide video and audio" set to "to silence (pause)", the music pauses when the fade ends and resumes from the same point, again with a fade, when the video finishes.

## What's new in v2026.12.1

- **Steady presenter window**: clicking the "Use" switches in the Music tab could scroll the whole presenter window upwards. Fixed: the window no longer scrolls, only the panels do.
- The thumbnail strip follows the current slide without moving the rest of the interface.

To update: Settings > Updates > "Update", or install over the existing version.

## What InRegia does

- **Live PowerPoint presentations**: import the .pptx (drag it in or pick it) and present it with separate presenter and projector screens. Slides stay faithful to the original: with PowerPoint installed, PowerPoint itself converts them; with LibreOffice, InRegia supplies the engine with the document's fonts (Microsoft 365 cloud fonts, per-user installed fonts, fonts embedded in the file, fonts added by hand) and reports the ones it cannot find.
- **Transitions and animations**: morph, transitions (fade, push, wheel, blinds, checkerboard, curtains and others), per-paragraph animations, motion paths, spin, grow/shrink, transparency. Full table in the [README](https://github.com/Rotolino37/inregia#powerpoint-compatibility).
- **Projector**: opens only when you press "Project" (F5), after you choose the screen; it stays always on top. Esc turns it off. A lock keeps the audience screen fixed.
- **Video and audio**: never start on their own; one-click Play, video preview in the presenter view, a warning if you move past a video you have not started.
- **Audio control**: mixer with faders up to +12 dB, VU meters, a 10-band equalizer with 21 styles, background music with a queue, crossfade and automatic ducking during videos.
- **Music**: built-in (7 genres, genre filter), global and per presentation, with drag and drop of files.
- **Five languages**: Italian, English, German, French, Spanish.
- **One-click updates** for InRegia and LibreOffice, only if you agree to the update check.

## Known limitations

- While the files are not yet digitally signed, Windows may show "Windows protected your PC": choose "More info" and then "Run anyway".
- Without PowerPoint, LibreOffice may lay out very long or auto-fitted text slightly differently. Not supported: colour changes in emphasis animations, triggers (clicking a shape), per-word or per-letter animations (animated as a single block).

File verification: `SHA256SUMS.txt`.

Code signing policy: [CODE_SIGNING_POLICY.md](https://github.com/Rotolino37/inregia/blob/main/CODE_SIGNING_POLICY.md). Privacy: InRegia does not collect or send data; it connects to the internet only to download the components you choose and, if you allow it, to check for updates (GitHub and The Document Foundation).
