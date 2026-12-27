import {useRef, useState} from "react";
import s from "./Editor.module.css";
import {addPendingPhoto, getPhotoName, getPhotoUrl, PHOTO_TYPES} from "./pendingPhotos.js";

/** Takes photos that are dropped on it or chosen with a click. `onAdd` gets their paths. */
function PhotoDrop({multiple = false, onAdd, children, label}) {
    const [isOver, setOver] = useState(false);
    const [error, setError] = useState("");

    function addFiles(files) {
        const accepted = files.filter(file => PHOTO_TYPES.includes(file.type));
        const rejected = files.filter(file => !accepted.includes(file));
        setError(rejected.length
            ? `Only JPEG, PNG and WebP photos work. Not added: ${rejected.map(file => file.name).join(", ")}`
            : "");
        if (accepted.length) onAdd((multiple ? accepted : accepted.slice(0, 1)).map(addPendingPhoto));
    }

    function onDrop(event) {
        setOver(false);
        if (!event.dataTransfer.files.length) return;
        event.preventDefault();
        addFiles([...event.dataTransfer.files]);
    }

    return (
        <div className={`${s.photo_drop} ${isOver ? s.photo_drop_over : ""}`} onDrop={onDrop}
             onDragOver={event => {
                 if (!event.dataTransfer.types.includes("Files")) return;
                 event.preventDefault();
                 setOver(true);
             }}
             onDragLeave={() => setOver(false)}>
            {children}
            <label className={s.photo_choose}>
                {label}
                <input type="file" accept={PHOTO_TYPES.join()} multiple={multiple} onChange={event => {
                    addFiles([...event.target.files]);
                    event.target.value = ""; // so that choosing the same file again works
                }}/>
            </label>
            {error && <p className={s.error}>{error}</p>}
        </div>
    );
}

const Thumbnail = ({path}) => <img src={getPhotoUrl(path)} alt={getPhotoName(path)} title={getPhotoName(path)} draggable={false}/>;

export function PhotoField({path, onChange, isCover = false, onUseAsCover}) {
    return (
        <PhotoDrop onAdd={([newPath]) => onChange(newPath)}
                   label={path ? "Replace: drop a photo here or click" : "Drop a photo here or click to choose"}>
            {path && (
                <figure className={s.photo}>
                    <Thumbnail path={path}/>
                    <figcaption>{getPhotoName(path)}</figcaption>
                    {!isCover && <button type="button" onClick={() => onUseAsCover(path)}>Use as cover</button>}
                </figure>
            )}
        </PhotoDrop>
    );
}

export function GalleryField({paths, onChange, onUseAsCover}) {
    const draggedIndex = useRef(null);

    function move(from, to) {
        if (from === null || to < 0 || to >= paths.length) return;
        const moved = paths.toSpliced(from, 1);
        onChange(moved.toSpliced(to, 0, paths[from]));
    }

    return (
        <PhotoDrop multiple label="Drop photos here or click to choose" onAdd={added => onChange([...paths, ...added])}>
            <ul className={s.gallery}>
                {paths.map((path, index) => (
                    // The same photo can be in a gallery twice
                    <li key={`${path}-${paths.indexOf(path) === index ? "" : index}`} className={s.photo} draggable
                        onDragStart={() => {
                            draggedIndex.current = index;
                        }}
                        onDragEnd={() => {
                            draggedIndex.current = null;
                        }}
                        onDragOver={event => {
                            if (draggedIndex.current !== null) event.preventDefault();
                        }}
                        onDrop={() => move(draggedIndex.current, index)}>
                        <Thumbnail path={path}/>
                        <div className={s.photo_buttons}>
                            <button type="button" aria-label="Move left" disabled={index === 0} onClick={() => move(index, index - 1)}>←</button>
                            <button type="button" aria-label="Move right" disabled={index === paths.length - 1} onClick={() => move(index, index + 1)}>→</button>
                            <button type="button" onClick={() => onUseAsCover(path)}>Cover</button>
                            <button type="button" aria-label="Remove photo" onClick={() => onChange(paths.toSpliced(index, 1))}>✕</button>
                        </div>
                    </li>
                ))}
            </ul>
        </PhotoDrop>
    );
}
