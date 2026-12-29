import {useContext, useLayoutEffect, useRef, useState} from "react";
import {flushSync} from "react-dom";
import s from "./Editor.module.css";
import {AddingContext} from "./AddingContext.js";

/**
 * Takes files that are dropped on it or chosen with a click. `accept` is what the file picker offers, `isAccepted` checks
 * a file, and `onAdd` gets the accepted ones, each as returned by `prepare`. That may take time or fail: an error is shown
 * like that of a wrong file, and the other files are still added.
 */
function FileDrop({accept, isAccepted, expected, multiple = false, prepare = file => file, onAdd, children, label}) {
    const [isOver, setOver] = useState(false);
    const [error, setError] = useState("");
    const [preparing, setPreparing] = useState(0); // how many times files were added that aren't ready yet
    const changeAddingCount = useContext(AddingContext);
    const latestOnAdd = useRef(null);

    // The post may change while files are prepared, and an older onAdd would undo that
    useLayoutEffect(() => {
        latestOnAdd.current = onAdd;
        return () => {
            latestOnAdd.current = null;
        };
    }, [onAdd]);

    function changeCount(change) {
        setPreparing(count => count + change);
        changeAddingCount(count => count + change);
    }

    async function addFiles(files) {
        const accepted = files.filter(isAccepted);
        const rejected = files.filter(file => !accepted.includes(file));
        const problems = rejected.length ? [`Only ${expected} work. Not added: ${rejected.map(file => file.name).join(", ")}.`] : [];
        setError(problems.join(" "));
        if (!accepted.length) return;

        changeCount(1);
        const results = await Promise.allSettled((multiple ? accepted : accepted.slice(0, 1)).map(async file => prepare(file)));
        const ready = results.filter(({status}) => status === "fulfilled").map(({value}) => value);
        const failed = results.filter(({status}) => status === "rejected").map(({reason}) => reason.message);
        // At once, so that files of another drop that are ready now get an onAdd that knows about these
        flushSync(() => {
            // Nothing to do if this block was deleted in the meantime
            if (ready.length) latestOnAdd.current?.(ready);
            if (failed.length) setError([...problems, ...failed, ...(ready.length ? ["The other files were added."] : [])].join(" "));
            changeCount(-1);
        });
    }

    function onDrop(event) {
        setOver(false);
        if (!event.dataTransfer.files.length) return;
        event.preventDefault();
        addFiles([...event.dataTransfer.files]);
    }

    return (
        <div className={`${s.file_drop} ${isOver ? s.file_drop_over : ""}`} onDrop={onDrop}
             onDragOver={event => {
                 if (!event.dataTransfer.types.includes("Files")) return;
                 event.preventDefault();
                 setOver(true);
             }}
             onDragLeave={() => setOver(false)}>
            {children}
            <label className={s.file_choose}>
                {preparing ? "Adding…" : label}
                <input type="file" accept={accept} multiple={multiple} onChange={event => {
                    addFiles([...event.target.files]);
                    event.target.value = ""; // so that choosing the same file again works
                }}/>
            </label>
            {error && <p className={s.error}>{error}</p>}
        </div>
    );
}

export default FileDrop;
