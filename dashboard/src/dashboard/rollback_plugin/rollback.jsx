import { wlName } from '../../wl-names';
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { __ } from "@wordpress/i18n";
import NxPage, { NxSection } from '../../components/nx-page';
import { NxIcon } from '../../components/nx-ui-icons';
import NxSelect from '../../components/nx-select';
const RollBack = () => {
  // --- BLOCKS DATA ---
  const blocksData = nxtext_ajax_object?.dashData;
  const blocksVersions = blocksData?.rollbacVer || [];
  const blocksUrl = nxtext_ajax_object?.tpgb_url || "";

  // --- EXTENSION DATA ---
  const extData = nxtext_ajax_object?.dashData;
  const extVersions = extData?.ext_rollbacVer || [];
  const extUrl = nxtext_ajax_object?.nxtex_url || "";

  const [blocksVer, setBlocksVer] = useState(blocksVersions[0] || "");
  const [extVer, setExtVer] = useState(extVersions[0] || "");

  const navigate = useNavigate();

  useEffect(() => {
    if (blocksData?.whiteLabel?.nxt_rollback_tab === "on" || extData?.whiteLabel?.nxt_rollback_tab === "on") {
      navigate("/");
    }
  }, [blocksData?.whiteLabel?.nxt_rollback_tab, extData?.whiteLabel?.nxt_rollback_tab, navigate]);

  const handleRollback = (type) => {
    const confirmMsg = __("Are you sure you want to reinstall the previous version?", 'nexter-extension');
    if (!window.confirm(confirmMsg)) return;

    if (type === "blocks" && blocksData?.tpgbRollbackUrl) {
      let url = blocksData.tpgbRollbackUrl.replace("TPGB_VERSION", blocksVer).replace(/&amp;/g, "&");
      window.location.href = url;
    }

    if (type === "ext" && extData?.rollbackUrl) {
      let url = extData.rollbackUrl.replace("NEXTER_EXT_VER", extVer).replace(/&amp;/g, "&");
      window.location.href = url;
    }
  };

  /* One row per plugin that has earlier versions on offer: what it is, which
     version to go back to, and the action. The warning is said once for the
     page rather than repeated under each plugin. */
  const extName = wlName('extension') || __('Nexter Extension', 'nexter-extension');
  const blocksName = wlName('blocks') || __('Nexter Blocks', 'nexter-extension');
  const rows = [
    extVersions.length > 0 && {
      key: 'ext',
      name: extName,
      logo: extUrl + 'assets/svg/products/nexter-extension-square.svg',
      versions: extVersions,
      value: extVer,
      onChange: setExtVer,
    },
    blocksVersions.length > 0 && {
      key: 'blocks',
      name: blocksName,
      logo: extUrl + 'assets/svg/products/nexter-blocks-square.svg',
      versions: blocksVersions,
      value: blocksVer,
      onChange: setBlocksVer,
    },
  ].filter(Boolean);

  return (
      <NxPage narrow title={__('Rollback Plugin', 'nexter-extension')}>
        <NxSection
          title={__('Roll back to an earlier version', 'nexter-extension')}
          description={__('If an update causes a problem, reinstall a previous release of the FREE plugin.', 'nexter-extension')}
        >
          <div className="nx-alert nx-alert--warning" role="status">
            <span className="nx-alert__icon" aria-hidden="true"><NxIcon.warning size={18} /></span>
            <div className="nx-alert__body">
              {__("Warning: Please backup your database before making the rollback.", 'nexter-extension')}
            </div>
          </div>

          <ul className="nxt_card nxt_list">
            {rows.map((row) => (
              <li className="nxt_list__row nxt_rollback" key={row.key}>
                <img src={row.logo} draggable={false} className="nxt_product__logo nxt_product__logo--square" alt="" />
                <div className="nxt_product__text">
                  <h4 className="nxt_product__name">{row.name}</h4>
                  <p className="nxt_product__desc">{__('FREE Version', 'nexter-extension')}</p>
                </div>
                <div className="nxt_rollback_row">
                  <NxSelect
                    className="nxt_rollback_select"
                    options={row.versions.map((v) => ({ label: v, value: v }))}
                    value={row.value}
                    onChange={row.onChange}
                    placeholder={__("Select version", 'nexter-extension')}
                    ariaLabel={row.name + ' ' + __('version', 'nexter-extension')}
                  />
                  <button type="button" className="nx-btn nx-btn--secondary nx-btn--sm" onClick={() => handleRollback(row.key)}>
                    {__("Rollback", 'nexter-extension')}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </NxSection>
      </NxPage>
  );
};

export default RollBack;