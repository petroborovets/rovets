import {useRef} from "react";
import s from "./Editor.module.css";
import FileDrop from "./FileDrop.jsx";
import {convertHeic} from "./api.js";
import {addPendingPhoto, getPhotoName, getPhotoUrl, PHOTO_TYPES} from "./pendingPhotos.js";

// By name, because not every system knows the type of these files
const isHeic = (file) => /\.hei[cf]$/i.test(file.name);

/** `onAdd` gets the paths of the new photos. */
const PhotoDrop = ({onAdd, ...props}) => (
    <FileDrop accept={[...PHOTO_TYPES, ".heic", ".heif"].join()} isAccepted={file => PHOTO_TYPES.includes(file.type) || isHeic(file)}
              expected="JPEG, PNG, WebP and HEIC photos" onAdd={files => onAdd(files.map(addPendingPhoto))}
              prepare={file => isHeic(file) ? convertHeic(file) : file} {...props}/>
);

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
