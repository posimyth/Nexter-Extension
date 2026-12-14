import { __ } from '@wordpress/i18n';
import { Link } from 'react-router-dom';

const Create_new = (props) =>{
    return(
          <div className="nxt-code-start-main">
            <h2 className="nxt-code-medium-text">{__('Welcome to Nexter Code Snippets','nexter-extension')}</h2>
            <h3 className="nxt-code-desc-text">{__('Easily add custom PHP, JS, or CSS to extend your site no need to edit theme files or create a child theme. Enjoy safe customization with built-in fail detection, so you never have to worry about breaking your site.','nexter-extension')}</h3>
            <Link to="new" state={{ type: props?.activeType || 'php' }} className="nxt-add-new-code"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 16 16"><path stroke="#f0f0f1" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.333" d="M8 3.332v9.333M3.333 8h9.333"/></svg>{__('Add New Snippet','nexter-extension')}</Link>
          </div>
    );
}
export default Create_new;