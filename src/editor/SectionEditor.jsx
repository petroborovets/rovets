import {useState} from "react";
import s from "./Editor.module.css";
import {GalleryField, PhotoField} from "./PhotoFields.jsx";
import {BLOCK_TYPES, createBlock, createItem, LANGUAGE_NAMES, LANGUAGES, toMapUrl, toVideoUrl} from "./postModel.js";
import RichText from "./RichText.jsx";

/** The same field in both languages, side by side. `value` is {en, ukr}. */
export function TextPair({value, onChange, label, isRich = true, ...props}) {
    return (
        <div className={s.pair}>
            {LANGUAGES.map(language => {
                const fieldProps = {
                    "value": value[language],
                    "label": `${label}, ${LANGUAGE_NAMES[language]}`,
                    "placeholder": `${label} (${LANGUAGE_NAMES[language]})`,
                };
                const change = (text) => onChange({...value, [language]: text});
                return isRich
                    ? <RichText key={language} {...fieldProps} {...props} onChange={change}
                                onEnter={props.onEnter && (() => props.onEnter(language))}
                                autoFocus={props.autoFocus === language}/>
                    : <input key={language} className={s.input} value={fieldProps.value} aria-label={fieldProps.label}
                             placeholder={fieldProps.placeholder} onChange={event => change(event.target.value)}/>;
            })}
        </div>
    );
}

function ListField({items, onChange}) {
    const [focused, setFocused] = useState({}); // the item that Enter has just added

    function addAfter(index, language) {
        const item = createItem();
        setFocused({key: item.key, language});
        onChange(items.toSpliced(index + 1, 0, item));
    }

    return (
        <>
            <ul className={s.list}>
                {items.map((item, index) => (
                    <li key={item.key}>
                        <TextPair label={`Item ${index + 1}`} value={item} onChange={value => onChange(items.with(index, value))}
                                  onEnter={language => addAfter(index, language)}
                                  autoFocus={focused.key === item.key && focused.language}/>
                        <Controls name="item" list={items} index={index} onChange={onChange}/>
                    </li>
                ))}
            </ul>
            <button type="button" onClick={() => addAfter(items.length - 1, "en")}>+ Item</button>
        </>
    );
}

function UrlField({value, onChange, convert, placeholder}) {
    return <input className={s.input} value={value} onChange={event => onChange(convert(event.target.value))}
                  placeholder={placeholder} aria-label={placeholder}/>;
}

/** Buttons that move or delete one item of a list. */
export function Controls({name, list, index, onChange}) {
    const move = (to) => onChange(list.toSpliced(index, 1).toSpliced(to, 0, list[index]));

    return (
        <div className={s.controls}>
            <button type="button" aria-label={`Move ${name} up`} disabled={index === 0} onClick={() => move(index - 1)}>↑</button>
            <button type="button" aria-label={`Move ${name} down`} disabled={index === list.length - 1} onClick={() => move(index + 1)}>↓</button>
            <button type="button" aria-label={`Delete ${name}`} onClick={() => onChange(list.toSpliced(index, 1))}>✕</button>
        </div>
    );
}

function BlockField({block: {type, value}, onChange, onUseAsCover}) {
    switch (type) {
        case "paragraph":
            return <TextPair label="Paragraph" value={value} onChange={onChange}/>;
        case "list":
            return <ListField items={value} onChange={onChange}/>;
        case "image":
            return <PhotoField path={value} onChange={onChange} onUseAsCover={onUseAsCover}/>;
        case "images":
            return <GalleryField paths={value} onChange={onChange} onUseAsCover={onUseAsCover}/>;
        case "youtubeVideo":
            return <UrlField value={value} onChange={onChange} convert={toVideoUrl} placeholder="Link to a YouTube video"/>;
        case "map":
            return <UrlField value={value} onChange={onChange} convert={toMapUrl}
                             placeholder="Google Maps: Share > Embed a map > Copy HTML, and paste it here"/>;
        default:
            return <p>The editor doesn&apos;t know this block. It stays as it is.</p>;
    }
}

/** A button between blocks that opens the choice of block types. */
function AddBlock({onAdd}) {
    const [isOpen, setOpen] = useState(false);

    if (!isOpen) {
        return <button type="button" className={s.add_block} onClick={() => setOpen(true)}>+ Block</button>;
    }
    return (
        <div className={s.block_types}>
            {Object.entries(BLOCK_TYPES).map(([type, name]) => (
                <button key={type} type="button" onClick={() => {
                    setOpen(false);
                    onAdd(createBlock(type));
                }}>{name}</button>
            ))}
            <button type="button" aria-label="Cancel" onClick={() => setOpen(false)}>✕</button>
        </div>
    );
}

export function SectionEditor({section, onChange, onUseAsCover, children}) {
    const {blocks} = section;
    const changeBlocks = (newBlocks) => onChange({...section, blocks: newBlocks});
    const addAt = (index) => (block) => changeBlocks(blocks.toSpliced(index, 0, block));

    return (
        <section className={s.section}>
            <div className={s.block_header}>
                <h2>Section</h2>
                {children}
            </div>
            <TextPair label="Heading" isRich={false} value={section.heading} onChange={heading => onChange({...section, heading})}/>
            <AddBlock onAdd={addAt(0)}/>
            {blocks.map((block, index) => (
                <div key={block.key}>
                    <div className={s.block}>
                        <div className={s.block_header}>
                            <h3>{BLOCK_TYPES[block.type] ?? block.type}</h3>
                            <Controls name="block" list={blocks} index={index} onChange={changeBlocks}/>
                        </div>
                        <BlockField block={block} onUseAsCover={onUseAsCover}
                                    onChange={value => changeBlocks(blocks.with(index, {...block, value}))}/>
                    </div>
                    <AddBlock onAdd={addAt(index + 1)}/>
                </div>
            ))}
        </section>
    );
}
