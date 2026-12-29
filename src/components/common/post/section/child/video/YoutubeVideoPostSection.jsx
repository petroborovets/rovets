import s from './YutubeVideoPostSection.module.css';

function YoutubeVideoPostSection({videoSrc}) {
    return (
        <div className={s.youtube_video_post_section}>
            <iframe
                loading="lazy"
                src={videoSrc}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                title="Embedded youtube"
            />
        </div>
    )
}

export default YoutubeVideoPostSection;