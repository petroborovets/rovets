import {useState} from "react";
import s from "./Editor.module.css";

/**
 * Takes files that are dropped on it or chosen with a click. `accept` is what the file picker offers, `isAccepted` checks
 * a file, and `onAdd` gets the accepted ones. It may return a promise, whose error is shown like that of a wrong file.
 */
function FileDrop({accept, isAccepted, expected, multiple = false, onAdd, children, label}) {
    const [isOver, setOver] = useState(false);
    const [error, setError] = useState("");

    async function addFiles(files) {
        const accepted = files.filter(isAccepted);
        const rejected = files.filter(file => !accepted.includes(file));
        setError(rejected.length ? `Only ${expected} work. Not added: ${rejected.map(file => file.name).join(", ")}` : "");
        if (!accepted.length) return;
        try {
            await onAdd(multiple ? accepted : accepted.slice(0, 1));
        } catch (addError) {
            setError(addError.message);
        }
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
                {label}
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
