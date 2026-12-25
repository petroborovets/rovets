import s from './ParagraphPostSection.module.css';

function ParagraphPostSection({ text }) {
    return <p className={s.paragraph_section} dangerouslySetInnerHTML={{__html: text}}/>
}

export default ParagraphPostSection;