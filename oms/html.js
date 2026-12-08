export const e = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);
export const icon = (name, className = '') => '<svg class="icon ' + className + '" aria-hidden="true"><use href="#' + name + '"/></svg>';
