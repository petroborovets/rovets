/**
 * The R of ROVETS, drawn as one line from start to finish, like a ride on a map.
 *
 * public/favicon.svg is the same drawing with a thinner line: here it is as thick as the letters beside it. Browsers load
 * that file on its own, so it can't use the colors from App.css.
 */
function LogoMark({className}) {
    return (
        <svg className={className} viewBox="10 8 78 89" aria-hidden="true">
            <path d="M24 68V34Q24 16 42 16H54A20.5 20.5 0 0 1 54 57H45L70 80" fill="none" stroke="currentColor"
                  strokeWidth="14" strokeLinecap="round" strokeLinejoin="round"/>
            <circle cx="24" cy="80" r="9.5" fill="none" stroke="currentColor" strokeWidth="7"/>
            <circle cx="74" cy="83" r="13" fill="var(--route)"/>
        </svg>
    );
}

export default LogoMark;
