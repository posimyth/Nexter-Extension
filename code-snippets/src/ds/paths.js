/**
 * Where the snippets screens live in the hash route.
 *
 * On their own admin page the list is #/ and a snippet #/edit/5. Inside the
 * main dashboard they sit under #/code_snippets, so the dashboard sets the
 * base before rendering them and every link goes through csPath().
 */
let base = '';

export const setCsBase = ( b ) => {
	base = b || '';
};

export const csPath = ( p = '/' ) => ( base ? ( '/' === p ? base : base + p ) : p );

/** True while the screens are shown inside the main dashboard. */
export const csEmbedded = () => !! base;
