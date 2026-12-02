/* Mejora visual: conserva intactos los formularios y flujos de Keycloak. */
(() => {
  function initializeBrandPanel() {
    const login = document.querySelector('.login-pf-page')
    if (!login || document.querySelector('.boutique-story')) return

    const shoppingBag = '<svg viewBox="0 0 48 42" fill="none" aria-hidden="true"><path d="M12 12h24l3 26H9l3-26Z" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M18 15V9a6 6 0 0 1 12 0v6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>'

    const panel = document.createElement('aside')
    panel.className = 'boutique-story'
    panel.setAttribute('aria-label', 'Boutique POS')
    panel.innerHTML = `
      <svg class="boutique-contours" viewBox="0 0 240 1000" preserveAspectRatio="none" fill="none" aria-hidden="true" focusable="false">
        <path d="M30-60C270 170 230 240 120 420S10 660 180 1060"/>
        <path d="M65-60C305 170 265 240 155 420S45 660 215 1060"/>
        <path d="M100-60C340 170 300 240 190 420S80 660 250 1060"/>
      </svg>
      <div class="boutique-wordmark">${shoppingBag}<span>BOUTIQUE POS</span></div>
      <div class="boutique-story-content">
        <p class="boutique-eyebrow">GESTIÓN PARA BOUTIQUES</p>
        <h2>Tu colección.<br>Tu negocio.<br><em>En armonía.</em></h2>
        <div class="boutique-story-rule" aria-hidden="true"></div>
        <p class="boutique-description">Ventas, inventario, caja, clientes y reportes en un solo lugar.</p>
      </div>
      <p class="boutique-story-footer">MODA MASCULINA · FEMENINA</p>
    `

    login.before(panel)
    document.body.classList.add('boutique-split-layout')

    const header = document.getElementById('kc-header-wrapper')
    if (header) {
      header.classList.add('boutique-login-brand')
      header.innerHTML = `<span class="boutique-mobile-brand">${shoppingBag}Boutique POS</span><span>PORTAL DE GESTIÓN</span>`
      const card = login.querySelector('.card-pf')
      const brandHeader = document.getElementById('kc-header')
      if (card && brandHeader) card.prepend(brandHeader)
    }

    const form = document.getElementById('kc-form-login')
    if (form) {
      const title = document.getElementById('kc-page-title')
      const subtitle = document.createElement('p')
      subtitle.className = 'boutique-login-subtitle'
      subtitle.textContent = 'Ingresa tus credenciales para acceder al sistema.'
      title?.after(subtitle)
      const username = document.getElementById('username')
      const password = document.getElementById('password')
      username?.setAttribute('placeholder', 'Ingresa tu usuario o correo')
      password?.setAttribute('placeholder', 'Ingresa tu contraseña')
    }

    const passwordNew = document.getElementById('password-new')
    const passwordConfirm = document.getElementById('password-confirm')
    if (passwordNew && passwordConfirm) {
      for (const input of [passwordNew, passwordConfirm]) {
        input.minLength = Math.max(input.minLength, 8)
        input.required = true
        const updateLengthMessage = () => {
          input.setCustomValidity(input.value.length > 0 && input.value.length < input.minLength
            ? `La contraseña debe tener al menos ${input.minLength} caracteres.` : '')
        }
        input.addEventListener('input', updateLengthMessage)
        input.addEventListener('change', updateLengthMessage)
        input.addEventListener('invalid', updateLengthMessage)
      }
      const help = document.createElement('p')
      help.id = 'boutique-password-help'
      help.className = 'boutique-password-help'
      help.textContent = 'La contraseña debe tener al menos 8 caracteres.'
      const helpAnchor = passwordNew.closest('.pf-c-input-group') || passwordNew
      helpAnchor.after(help)
      for (const input of [passwordNew, passwordConfirm]) {
        const descriptions = new Set((input.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean))
        descriptions.add(help.id)
        input.setAttribute('aria-describedby', [...descriptions].join(' '))
      }
    }

    const card = login.querySelector('.card-pf')
    if (card) {
      const footer = document.createElement('div')
      footer.className = 'boutique-login-footer'
      footer.textContent = `© ${new Date().getFullYear()} Boutique POS`
      card.after(footer)
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeBrandPanel, { once: true })
  } else {
    initializeBrandPanel()
  }
})()
