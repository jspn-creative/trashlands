# Review pages

`assets/review-page.html` is one page that shows pictures to the user and collects an answer. This reference names its parts, so the user and an agent can refer to one part and mean the same thing. The page is at version 8 and is made to be changed. If a session shows a better way to review, change the template, raise the version in the label at its foot, and add a line to the history below.

A page is not always the right tool, and each page costs the user effort. If the user wants to look at the running project, give the address and the port. If the user asks to see one thing, show that one picture in the reply. Use a page when the user must compare pictures or rate them, and stop using pages when the user says so.

## How to use it

1. Copy the whole file into the `html` value of the render tool.
2. Write a short title in the `<h3 id="title">` element and the intro as plain text in the `<p id="intro">` element, and fill in the `DATA` object at the top of the script. Leave the rest as it is.
3. Write every image as one complete absolute path in a quoted string. The chat inlines only such paths.
4. Test the page in a browser before you send it. The chat adds its own styles for `.oc-button`, `.oc-option`, and `.oc-box`, so give the test copy a stand-in for them, at least `.oc-button { display: inline-flex }`. A test copy with no such styles hid a fault in version 4.
5. Send it with `awaitAnswer` if your next step needs the answer. Send it with `answerLater` if you can continue without the answer.

The answer holds `decision` (the id of the chosen option, or null), `shown` (the id of the picture on screen at the time), `picks`, `changes` ("keep" or "revert" for each change), `ratings`, and `notes`. The chat adds its own note field under the page. The user can send that note with an option or without one.

## Parts

- Viewer: the large picture of the current item. Its badge says "Real game" for a proof and "Concept, not the game" for a concept.
- Size toggle: switches every picture between the sizes in `DATA.sizes`, for example desktop and phone.
- Hold to compare: a button on the viewer that shows another picture while the user holds it, for example the game before the change. The user asked for this part on every review. Every picture of the real project carries a hold for "before all changes". In a later round, every picture also carries a hold for "the last version". So capture the before picture of every frame that you plan to show, before the first change. For a frame that you add later, take the before picture from a checkout of the starting commit. An item can carry its own picture for a hold, so one page can cover several maps.
- Change list: one row for each change that the round made, with a "Keep it" and a "Revert it" button. Use it when the user approves changes. Each row stands alone.
- Choose button: lets the user choose one item for each group of a grouping, for example one direction for each map. It chooses between candidates. Do not use it to approve changes, because a choice on one picture clears the choice on another picture of the same group. It shows only when `DATA.pick` is set. With other labels, the same button approves the look of each group, for example each map of a proof round.
- Group line: says which group the current picture is in, for example "Brush strokes, Seedream: 1 of 3. Picture 2 of 3 in it." It shows when the page has two or more groups.
- Current item box: the name of the current item, the Previous and Next buttons, one short remark, the stars, and the picture note. It sits under the viewer, so the user rates a picture without a scroll. The left and right arrow keys also step through the items.
- Stars: a rating from 1 to 5 for the current item. A second click on the same star clears it.
- Picture note: a note on the current item.
- Strip: one row of small pictures of every item. It shows a check mark on a chosen item, the rating, and a pencil mark on an item with a note.
- Group toggle: orders the strip by one of the groupings in `DATA.groupings`, for example by model or by wording.
- Things to know: short facts for the decision.
- Decision list: the options. The user can leave all of them and answer in the note field.
- Sent line: after the user sends the answer, the page folds to one line that says "Sent" with the title and the answer. A button on it opens the page again.
- Template label: the name and the version of the template, at the foot of the page. Keep it, so the user can name the page that they want changed. The chat folds the page away after the user sends it, so also name the template and its version in the reply that goes with the page.

## What the user said about reviews

- 2026-12-05: hold to compare "has been great every time".
- 2026-12-05: stars are easier to read than buttons with the numbers 1 to 5 and no label.
- 2026-12-05: with many pictures, it is tiring to scroll down, choose one, and scroll back up to the viewer. The current item box and the Previous and Next buttons are the answer to that. The chat sizes the page to its full height, so a viewer that sticks to the top of the page does not work.
- 2026-12-05: every review needs a way to suggest another direction or to add a note without one of the offered options.
- 2026-12-05: a remark from the agent on a picture states a fact. The agent's taste was wrong about the user's choice, so do not write a verdict.
- 2026-12-05: engine terms on a card, for example "1 extra quad", mean nothing to the user.
- 2026-12-05: an option with a condition in its detail ("a map without a choice waits") made the user explain themselves in a note, because no option fit. The user's ratings and notes are choices too. Write an option as one action, and treat the notes as the answer when no option is chosen.
- 2026-12-05: the badge on the viewer was not readable over most pictures. Version 3 gives it a solid background.
- 2026-12-06: on version 4, every picture showed two hold buttons, also where the picture had nothing to compare with, and the Approve button showed on pictures that had none. The user pressed buttons that did nothing. The cause was the `hidden` attribute, which the chat's button style overrides. Version 5 fixes it.
- 2026-12-06: a fact with the label "Open question" that asks nothing annoyed the user: "That is not a question." Ask the question, or state the fact with no label.
- 2026-12-06: the user wants to play a proof, not only look at a held frame. Give an address that starts a live match.
- 2026-12-06: a page showed two candidates as five pictures in one group, with frames and close crops in turn. The user: "It wasn't until the fourth photo that I noticed that I'm actually looking at two different options." Give each candidate its own group, name the candidates in the intro, and let the Choose button choose one candidate for the whole page.
- 2026-12-06: "I'm kind of bummed that I'm not shown the sprite sheet as I was in the very first round." Show every generated asset itself on the page, next to the frame that uses it.
- 2026-12-06: "I would be very happy if every single photo included a button to compare it to what it looked like before we started doing anything. [...] And then every time we iterate on anything, showing the last version is super nice." Some pictures of one page had both holds and the next picture had none. Be the same on every picture.
- 2026-12-06: the user could not tell whether an answer was sent, because the Send button stayed, and could not find one page among many in the chat. Version 7 folds a sent page to one line and gives each page a title. The user also said that tool calls made the chat jump while they filled in a page, and that the pop-up view of a page was the calm way to answer. Do as little as possible in the chat while a page waits for an answer.
- 2026-12-06: after six pages in one day: "okay, stop generating the HTML artifacts already and just give me a picture". The user had asked to see one thing, and a page was the wrong tool.
- 2026-12-06: a page for one map with three changes had an Approve button on each picture, and the pictures had names such as "a full intersection". The user approved one picture, then another, and the first approval went away: "So now I can't explicitly approve anything because I don't want to unintentionally un-approve something." The decision list asked about one of the three changes only, with two options that did not mirror each other: "I'm not sure if I'm approving a negative statement about a change or denying a positive statement". The user asked for options such as "yes" and "no", or "approve change" and "revert change", and for a picture to be named after the change that it shows, for example "Wider streets". Version 8 adds the change list for that. Also name a thing with the user's words, and say what it is, where the user can forget your name for it.
- 2026-12-06: five review pages were open at one time, after two larger rounds on the same day. The user: "Frankly, I just want to get this done and stop reviewing stuff", and handed the judgment for one item to the agent. Reviews cost the user effort. Put the items of one round on one page, keep the count of open pages low, and when a round only applies changes that the user already described, say that the user can hand the judgment to you.
- 2026-12-05: on a page for four maps, the user rated 25 pictures and wrote 13 picture notes in one pass. The stars and the picture notes carried more of the answer than the Choose button did.

## History

- v1, 2026-12-05: first version, built from three hand-written pages of the first session.
- v2, 2026-12-05: a hold can have its own picture for each item, an item can be a proof or a concept on its own, and the Choose button picks one item for each group. First used for the concept round of four maps. The user used it without a complaint about the scroll.
- v3, 2026-12-05: a solid background behind the badge, and guidance on the wording of options.
- v4, 2026-12-05: the user did not notice the template label, and the page was gone after the answer. The label is larger and starts with "Template:", and the reply names the template too. The intro is plain text in the page, so a page sent with `answerLater` carries its question. The Choose button can carry other labels, and an item can leave it out.
- v5, 2026-12-06: a hidden button stays hidden in the chat. Before this, the chat's button style showed every hold button and the Choose button on every picture.
- v6, 2026-12-06: a group line in the current item box, and guidance to give each candidate its own group and to show the generated asset.
- v7, 2026-12-06: a title at the top, and a sent page folds to one line. Guidance: the same holds on every picture, and fewer pages.
- v8, 2026-12-06: a change list with "Keep it" and "Revert it" for each change of a round.
