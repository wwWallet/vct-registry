// @ts-check
/** @param {Record<string, string | undefined>} env */
function getBranding(env) {
  const color = env.BRAND_PRIMARY_COLOR?.trim();
  return {
    name: env.BRAND_NAME?.trim() || 'wwWallet',
    primaryColor: color && /^#[0-9a-f]{6}$/i.test(color) ? color : '#048ba8',
  };
}

/**
 * @param {string} html
 * @param {ReturnType<typeof getBranding>} branding
 */
function renderBrandingHtml(html, branding) {
  const name = branding.name.replace(/[&"'<>]/g, (char) => `&#${char.charCodeAt(0)};`);
  return html.replace(/__BRAND_(NAME|PRIMARY_COLOR)__/g, (_, field) =>
    field === 'NAME' ? name : branding.primaryColor,
  );
}

exports.getBranding = getBranding;
exports.renderBrandingHtml = renderBrandingHtml;
