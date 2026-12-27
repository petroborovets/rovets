import {useLayoutEffect, useRef, useState} from "react";
import s from "./Editor.module.css";
import {createCode, createLink, serialize, toLinkUrl} from "./richText.js";

/** An editable text whose value is HTML, with buttons for bold, links and code while it has the focus. */
function RichText({value, onChange, label, placeholder, onEnter, autoFocus}) {
    const textRef = useRef(null);
    const shownValue = useRef(null);
    const linkRange = useRef(null);
    const [isFocused, setFocused] = useState(false);
    const [linkUrl, setLinkUrl] = useState(null); // null: the link field is closed

    // Changes from outside only: setting the HTML while typing would move the cursor
    useLayoutEffect(() => {
        if (value === shownValue.current) return;
        // A line break in the file is just a space on the site
        textRef.current.innerHTML = value.replace(/\s*\n\s*/g, " ");
        shownValue.current = value;
    }, [value]);

    useLayoutEffect(() => {
        if (autoFocus) textRef.current.focus();
    }, [autoFocus]);

    function emitChange() {
        const html = serialize(textRef.current);
        shownValue.current = html;
        onChange(html);
    }

    // Deprecated, but every browser supports it, and it is the only way that keeps undo working
    const run = (command, argument) => document.execCommand(command, false, argument);

    /** The link or code around the selection. */
    function findAround(range, selector) {
        const node = range.commonAncestorContainer;
        const element = (node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement)?.closest(selector);
        return textRef.current.contains(element) ? element : null;
    }

    function select(range) {
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
    }

    function getRange() {
        const selection = window.getSelection();
        const range = selection.rangeCount ? selection.getRangeAt(0).cloneRange() : null;
        if (range && textRef.current.contains(range.commonAncestorContainer)) return range;
        return null;
    }

    function toggleCode() {
        const range = getRange();
        if (!range) return;
        const code = findAround(range, "code");
        if (code) {
            // By hand, because browsers have no command for it. Undo skips this step.
            code.replaceWith(...code.childNodes);
            emitChange();
        } else if (!range.collapsed) {
            run("insertHTML", createCode(range.toString()));
        }
    }

    function openLinkField() {
        const range = getRange();
        if (!range) return;
        const link = findAround(range, "a[href]");
        if (link) range.selectNodeContents(link);
        linkRange.current = range;
        setLinkUrl(link?.getAttribute("href") ?? "");
    }

    function closeLinkField() {
        setLinkUrl(null);
        textRef.current.focus();
        select(linkRange.current);
    }

    function applyLink() {
        const url = toLinkUrl(linkUrl);
        closeLinkField();
        if (!url) run("unlink");
        else if (linkRange.current.collapsed) run("insertHTML", createLink(url, url));
        else run("createLink", url);
        emitChange();
    }

    function onKeyDown(event) {
        if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
        event.preventDefault();
        if (onEnter && !event.shiftKey) onEnter();
        else run("insertLineBreak");
    }

    function onPaste(event) {
        event.preventDefault();
        run("insertText", event.clipboardData.getData("text/plain").trim().replace(/\s*\n\s*/g, " "));
    }

    function onBlur(event) {
        if (event.currentTarget.contains(event.relatedTarget)) return;
        setFocused(false);
        setLinkUrl(null);
    }

    // Keeps the selection in the text while a button is clicked
    const keepFocus = (event) => event.preventDefault();

    return (
        <div className={s.rich_text} onFocus={() => setFocused(true)} onBlur={onBlur}>
            <div ref={textRef} className={s.input} contentEditable role="textbox" aria-multiline="true"
                 aria-label={label} data-placeholder={value ? undefined : placeholder}
                 onInput={emitChange} onKeyDown={onKeyDown} onPaste={onPaste}/>
            {isFocused && (
                <div className={s.toolbar} role="toolbar" aria-label="Formatting">
                    {linkUrl === null ? <>
                        <button type="button" onMouseDown={keepFocus} onClick={() => run("bold")} title="Bold"><b>B</b></button>
                        <button type="button" onMouseDown={keepFocus} onClick={openLinkField}>Link</button>
                        <button type="button" onMouseDown={keepFocus} onClick={toggleCode}>Code</button>
                    </> : <>
                        <input autoFocus value={linkUrl} onChange={event => setLinkUrl(event.target.value)}
                               placeholder="Address, or empty for no link" aria-label="Link address"
                               onKeyDown={event => {
                                   if (event.key !== "Enter" && event.key !== "Escape") return;
                                   // The focus goes back to the text, which would get the key too
                                   event.preventDefault();
                                   if (event.key === "Enter") applyLink();
                                   else closeLinkField();
                               }}/>
                        <button type="button" onMouseDown={keepFocus} onClick={applyLink}>Apply</button>
                    </>}
                </div>
            )}
        </div>
    );
}

export default RichText;
