import s from "./ListPostSection.module.css"

function ListPostSection({list}) {
    return (
        <ul className={s.post_section_list}>
            {
                list?.map((li, index) =>
                    <li className={s.post_section_list_child} key={li + index} dangerouslySetInnerHTML={{__html: li}}/>
                )
            }
        </ul>
    )
}

export default ListPostSection;