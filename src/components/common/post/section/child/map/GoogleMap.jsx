import s from './GoogleMap.module.css';

function GoogleMap({mapSrc}) {
    return (
        <div className={s.post_section_map}>
            <iframe src={mapSrc} className={s.post_section_map} loading="lazy" title="Google Maps"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"></iframe>
        </div>
    )
}

export default GoogleMap;