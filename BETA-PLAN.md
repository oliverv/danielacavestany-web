# Daniela Cavestany · Local beta execution plan

**Stage:** Plan ready for owner review. Implementation starts after the all-clear. The first implementation target is a local preview on `beta/daniela-series-editor`. Hosting, a production content store and publication are later decisions.

## 1. Correct Inicio in both languages

Remove the full moving text strip below the opening film, including the workshop reference and its mobile spacing. Preserve the opening film and the editorial section beneath it. Check the transition with the film playing and with the still poster.

Use Daniela’s supplied wording, “No fotografío lo extraordinario, sino lo que podemos pasar por alto.” The current Spanish home and portfolio both say “solemos.” Align the repeated quotation and review its English equivalent. On the homepage remove the forced break after the comma, balance the text within a responsive measure, and keep “por alto” together. For wide screens, try a two-line composition with one clause per line. Allow a narrower composition on phones. Accept the result only after checking that “por alto” does not sit alone as a short last line and that the signature link still has breathing room.

## 2. Preserve Bali as the editor’s starting collection

Inventory all 32 portfolio photographs, their paths, catalogue IDs, captions, order and three chapters. Record the four featured homepage references separately. Capture the current ES and EN page structure, gallery links, section anchors and lightbox behaviour as a baseline. Keep original artwork titles unless Daniela provides a translation. Leave unknown locations or translations blank for review.

Create one structured catalogue shared by both languages. A series has a stable ID, title and introduction in each language, three editable chapters and a draft or published state. Each photograph has a stable ID, image reference, title, place, alt text and order. Chapter membership and homepage selection reference the photograph by ID. Renaming chapters or captions must preserve existing Bali links and enquiry references.

## 3. Build the private editor and local backend

Provide a Spanish-first editor at a separate local address outside the public navigation. Use the website’s typography, warm background and restrained controls. The starting screen shows Bali, its chapters and photo thumbnails, plus **Nueva serie**. Opening a chapter shows a gallery that Daniela can edit directly.

The client workflow is **Nueva serie → título e introducción → tres capítulos → fotos → vista previa**. Daniela can choose existing images or upload new ones, enter titles and places, reorder photos, move them between chapters, replace an image or remove it from the selection. Provide a recoverable removal and retain originals shared by another chapter, series or the homepage. Show save status, missing required fields and a bilingual preview. Use a draft Formentera series for the demonstration only if clearly labelled as a demo.

For the beta, persist changes in a local backend with a catalogue database and local image storage. Validate uploads, generate web-sized derivatives, keep originals, and save catalogue changes atomically. A failed upload must leave existing work usable. Test persistence by restarting the editor. Bind editing and upload endpoints to the local machine. An unlisted address alone is insufficient for a hosted editor.

Generate private previews with the existing portfolio design, filters and lightbox. Keep drafts and management controls out of the public build and navigation. Before hosting, agree who owns the Git account and photo storage, how Daniela signs in and who may publish. Connect reviewed content to that destination through a publishing step so Daniela can keep using the same editor without Git commands.

## 4. Correct mobile composition and gallery behaviour

Fix the stylesheet ordering that overrides the phone layouts for selected photographs, biography, credentials and workshop programme. Set an individual focal point for each opening film and match its poster. Trial a taller opening on Home and a shorter opening on interior pages so the next section comes into view. Check the layered transition with reduced motion and a still poster. Keep all four gallery films user-controlled. Add a discreet pause/play control for looping heroes and a way to start playback when autoplay is blocked.

Verify that switching languages, refreshing and sharing preserve the selected series and chapter. Make portfolio photographs keyboard-operable. Check the artwork labels across home, portfolio and exhibition, and flag naming decisions for Daniela. Keep the known contact-form correction as the final website fix before the app phase.

## 5. Add Mobile App after website sign-off

Use the exact visible label **Mobile App** as a small text action in the existing design, proposed for the mobile footer. Provide an installable web app with its own icon and standalone launch. Use the supported installation prompt or concise platform-specific instructions after the visitor taps. In standalone mode hide the installation action. Keep the blank-slate, first-visit experience free of install banners. Test the ES and EN routes in the installed app and confirm media is fetched on demand.

## Local review and release gates

1. Show the Spanish and English homepages at phone, tablet and desktop widths with the reel removed and the approved quote balanced. Show each mobile hero with its poster and film.
2. Reconcile the 32 Bali artworks, three chapters and four homepage references against the baseline. Verify order, captions, image files, selected chapter and enquiry links.
3. Have Daniela create a draft series, rename all three chapters, add existing and new photos, edit title and place, reorder, remove and restore a photo, then reopen the saved draft. Show ES and EN previews alongside the original Bali gallery.
4. Confirm that the public build exposes neither draft content nor editor controls. Review the local preview before any remote push, merge, storage connection or deployment.
5. After the remaining website fixes are accepted, demonstrate **Mobile App** on iPhone and Android. Obtain the owner’s release decision before publication.
