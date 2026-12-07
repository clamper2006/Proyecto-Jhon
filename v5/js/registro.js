/* ===== registro.js — v4: validación real del formulario + pase digital =====
   Reglas (todas en funciones puras expuestas en window.RegistroValidators para poder probarlas):
   - Nombre: solo letras (con tildes/ñ), espacios, apóstrofo y guion; mínimo nombre y apellido.
   - Cédula/RIF: V/E + 6–9 dígitos, o RIF J/G/P/V/E + 8 dígitos + dígito verificador (se valida con el algoritmo del SENIAT).
   - Correo: formato RFC razonable, dominio con punto, TLD de letras; sugiere corrección de dominios comunes mal escritos.
   - Teléfono: móvil venezolano (0412/0414/0416/0422/0424/0426) o fijo (02xx); acepta +58, espacios y guiones.
   - Estado: lista cerrada de los 24 estados + "Fuera de Venezuela".
   - Ocupación (opcional): letras/números, sin símbolos raros. */
(function () {
  'use strict';
  var LETTERS = 'A-Za-zÁÉÍÓÚÜÑáéíóúüñ';
  var STATES = ['Amazonas', 'Anzoátegui', 'Apure', 'Aragua', 'Barinas', 'Bolívar', 'Carabobo', 'Cojedes', 'Delta Amacuro', 'Distrito Capital', 'Falcón', 'Guárico', 'La Guaira', 'Lara', 'Mérida', 'Miranda', 'Monagas', 'Nueva Esparta', 'Portuguesa', 'Sucre', 'Táchira', 'Trujillo', 'Yaracuy', 'Zulia', 'Fuera de Venezuela'];
  var squash = function (s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); };
  var allSame = function (digits) { return /^(\d)\1+$/.test(digits); };
  var title = function (s) { return s.toLowerCase().replace(new RegExp('(^|[ \\-\'])([' + LETTERS + '])', 'g'), function (m, a, b) { return a + b.toUpperCase(); }); };
  var SMALL = { de: 1, del: 1, la: 1, las: 1, los: 1, y: 1, e: 1, da: 1, di: 1, van: 1, von: 1 };

  function vName(raw) {
    var v = squash(raw), ok = { ok: true };
    if (!v) return { ok: false, msg: 'Escribe tu nombre y apellido.' };
    if (/\d/.test(v)) return { ok: false, msg: 'El nombre no puede contener números.' };
    if (!new RegExp('^[' + LETTERS + "]+([ '\\-][" + LETTERS + ']+)*$').test(v)) return { ok: false, msg: 'Usa solo letras (sin símbolos ni emojis).' };
    var words = v.split(/[ ]+/).filter(function (w) { return w.replace(/['\-]/g, '').length > 0; });
    var real = words.filter(function (w) { return !SMALL[w.toLowerCase()]; });
    if (real.length < 2) return { ok: false, msg: 'Incluye al menos tu nombre y un apellido.' };
    if (real.some(function (w) { return w.replace(/['\-]/g, '').length < 2; })) return { ok: false, msg: 'Cada nombre debe tener al menos 2 letras.' };
    if (v.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g, '').length < 5) return { ok: false, msg: 'El nombre es demasiado corto.' };
    if (/(.)\1{3,}/i.test(v)) return { ok: false, msg: 'Revisa tu nombre: hay letras repetidas de más.' };
    if (!/[aeiouáéíóúüAEIOUÁÉÍÓÚÜ]/.test(v)) return { ok: false, msg: 'Ese nombre no parece válido.' };
    var value = v.split(' ').map(function (w) { return SMALL[w.toLowerCase()] ? w.toLowerCase() : title(w); }).join(' ');
    value = value.charAt(0).toUpperCase() + value.slice(1);
    return { ok: true, value: value };
  }
  /* RIF/cédula: el dígito verificador del RIF se calcula con los pesos del SENIAT */
  function rifCheck(letter, num8) {
    var base = { V: 1, E: 2, J: 3, P: 4, G: 5 }[letter]; if (!base) return false;
    var w = [4, 3, 2, 7, 6, 5, 4, 3, 2], d = [base].concat(num8.split('').map(Number)), s = 0;
    for (var i = 0; i < 9; i++) s += d[i] * w[i];
    var r = 11 - (s % 11); return r >= 10 ? 0 : r;
  }
  function vDoc(raw) {
    var v = squash(raw).toUpperCase().replace(/[.\s]/g, '');
    if (!v) return { ok: false, msg: 'Escribe tu cédula o RIF.' };
    if (/[^VEJGP0-9\-]/.test(v)) return { ok: false, msg: 'Solo se permiten números y la letra inicial (V, E, J, G o P).' };
    var m;
    if ((m = /^([VE])?-?(\d{6,9})$/.exec(v))) {
      var num = m[2];
      if (allSame(num) || /^0+/.test(num)) return { ok: false, msg: 'Esa cédula no es válida.' };
      if (num.length < 6 || +num < 100000) return { ok: false, msg: 'Esa cédula no es válida.' };
      var l = m[1] || 'V';
      return { ok: true, value: l + '-' + num.replace(/\B(?=(\d{3})+(?!\d))/g, '.') };
    }
    if ((m = /^([VEJGP])-?(\d{8})-?(\d)$/.exec(v))) {
      if (allSame(m[2])) return { ok: false, msg: 'Ese RIF no es válido.' };
      if (rifCheck(m[1], m[2]) !== +m[3]) return { ok: false, msg: 'El dígito verificador del RIF no coincide. Revísalo.' };
      return { ok: true, value: m[1] + '-' + m[2] + '-' + m[3] };
    }
    return { ok: false, msg: 'Formato inválido. Ej.: V-18450920 o J-12345678-9.' };
  }
  var COMMON = { 'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmaill.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gnail.com': 'gmail.com', 'gmail.con': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.cm': 'gmail.com', 'hotmial.com': 'hotmail.com', 'hotmai.com': 'hotmail.com', 'hotmail.con': 'hotmail.com', 'hotmal.com': 'hotmail.com', 'outlok.com': 'outlook.com', 'outlook.con': 'outlook.com', 'yaho.com': 'yahoo.com', 'yahoo.con': 'yahoo.com', 'yahooo.com': 'yahoo.com', 'icloud.con': 'icloud.com' };
  function vEmail(raw) {
    var v = squash(raw).toLowerCase();
    if (!v) return { ok: false, msg: 'Escribe tu correo electrónico.' };
    if (/\s/.test(v)) return { ok: false, msg: 'El correo no puede tener espacios.' };
    if (v.length > 80) return { ok: false, msg: 'El correo es demasiado largo.' };
    var m = /^([a-z0-9](?:[a-z0-9._+\-]*[a-z0-9])?)@((?:[a-z0-9](?:[a-z0-9\-]*[a-z0-9])?\.)+[a-z]{2,24})$/.exec(v);
    if (!m || /\.\./.test(v)) return { ok: false, msg: 'Ese correo no es válido. Ej.: nombre@correo.com' };
    if (m[1].length > 64) return { ok: false, msg: 'La parte antes del @ es demasiado larga.' };
    if (/^(.)\1+$/.test(m[1].replace(/[^a-z0-9]/g, '')) && m[1].length > 3) return { ok: false, msg: 'Ese correo no parece real.' };
    var dom = m[2];
    if (COMMON[dom]) return { ok: false, msg: '¿Quisiste decir ' + m[1] + '@' + COMMON[dom] + '?', suggest: m[1] + '@' + COMMON[dom] };
    if (/^(test|prueba|example|ejemplo|fake|asdf)\./.test(dom) || /^(test|prueba|asdf|xxx|aaa|qwerty)$/.test(m[1])) return { ok: false, msg: 'Usa un correo real para recibir tu confirmación.' };
    return { ok: true, value: v };
  }
  function vPhone(raw) {
    var d = String(raw == null ? '' : raw).replace(/[^\d+]/g, '');
    if (!d) return { ok: false, msg: 'Escribe tu número de teléfono o WhatsApp.' };
    if (/[^\d+]/.test(d) || d.indexOf('+') > 0 || (d.match(/\+/g) || []).length > 1) return { ok: false, msg: 'El teléfono solo puede tener números.' };
    d = d.replace('+', '');
    if (d.indexOf('58') === 0 && d.length === 12) d = '0' + d.slice(2);
    else if (d.length === 10 && /^[24]/.test(d)) d = '0' + d;
    if (!/^0(4(12|14|16|22|24|26)|2\d{2})\d{7}$/.test(d)) return { ok: false, msg: 'Número inválido. Ej.: 0414-8253647 (móvil) o 0251-7342618 (fijo).' };
    var sub = d.slice(4);
    if (allSame(sub) || /^(0123456|1234567|7654321)$/.test(sub)) return { ok: false, msg: 'Ese número no parece real.' };
    return { ok: true, value: d.slice(0, 4) + '-' + d.slice(4), wa: '58' + d.slice(1) };
  }
  function vState(raw) {
    var v = squash(raw);
    if (!v) return { ok: false, msg: 'Selecciona tu estado.' };
    if (STATES.indexOf(v) === -1) return { ok: false, msg: 'Selecciona un estado de la lista.' };
    return { ok: true, value: v };
  }
  function vCompany(raw) {
    var v = squash(raw); if (!v) return { ok: true, value: '' };
    if (v.length < 3) return { ok: false, msg: 'Escribe al menos 3 caracteres o déjalo vacío.' };
    if (!new RegExp('^[' + LETTERS + '0-9][' + LETTERS + "0-9 ,.&/'\\-]*$").test(v)) return { ok: false, msg: 'Usa solo letras y números.' };
    if ((v.match(new RegExp('[' + LETTERS + ']', 'g')) || []).length < 3) return { ok: false, msg: 'Describe tu ocupación con palabras.' };
    if (/(.)\1{3,}/i.test(v) || /\d{4,}/.test(v)) return { ok: false, msg: 'Revisa el texto: evita números largos o caracteres repetidos.' };
    return { ok: true, value: v.charAt(0).toUpperCase() + v.slice(1) };
  }
  window.RegistroValidators = { name: vName, doc: vDoc, email: vEmail, phone: vPhone, state: vState, company: vCompany, STATES: STATES };

  /* ---------------- interfaz ---------------- */
  var form = document.getElementById('registration-form'); if (!form) return;
  var modal = document.getElementById('ticket-modal'), closeBtn = document.getElementById('close-modal-btn');
  var last = null;
  var FIELDS = [
    { id: 'reg-name', fn: vName, clean: function (s) { return s.replace(new RegExp("[^" + LETTERS + " '\\-]", 'g'), '').replace(/\s{2,}/g, ' '); } },
    { id: 'reg-doc', fn: vDoc, clean: function (s) { return s.toUpperCase().replace(/[^VEJGP0-9.\-]/g, ''); } },
    { id: 'reg-email', fn: vEmail, clean: function (s) { return s.replace(/\s/g, ''); } },
    { id: 'reg-phone', fn: vPhone, clean: function (s) { return s.replace(/[^\d+\-() ]/g, ''); } },
    { id: 'reg-state', fn: vState },
    { id: 'reg-company', fn: vCompany }
  ];
  var touched = {};
  function el(id) { return document.getElementById(id); }
  function show(f, res) {
    var inp = el(f.id), err = el('err-' + f.id);
    if (res.ok) { inp.removeAttribute('aria-invalid'); inp.classList.toggle('is-valid', !!inp.value.trim()); err.hidden = true; err.textContent = ''; }
    else {
      inp.setAttribute('aria-invalid', 'true'); inp.classList.remove('is-valid'); err.hidden = false; err.textContent = res.msg;
      if (res.suggest) {
        var b = document.createElement('button'); b.type = 'button'; b.textContent = ' Usar ' + res.suggest; b.style.cssText = 'font-weight:800;color:#00897b;text-decoration:underline';
        b.addEventListener('click', function () { inp.value = res.suggest; validate(f, true); inp.focus(); }); err.appendChild(b);
      }
    }
  }
  function validate(f, showIt) { var inp = el(f.id), res = f.fn(inp.value); if (showIt) show(f, res); return res; }
  FIELDS.forEach(function (f) {
    var inp = el(f.id); if (!inp) return;
    inp.addEventListener('input', function () {
      if (f.clean) { var c = f.clean(inp.value); if (c !== inp.value) inp.value = c; }
      if (touched[f.id]) validate(f, true);
    });
    inp.addEventListener('blur', function () { if (inp.value.trim() || touched[f.id]) { touched[f.id] = true; validate(f, true); } });
    inp.addEventListener('change', function () { touched[f.id] = true; validate(f, true); });
  });

  function openModal() {
    last = document.activeElement; modal.classList.remove('hidden'); modal.classList.add('flex');
    document.body.style.overflow = 'hidden'; document.body.classList.add('modal-open'); closeBtn.focus();
  }
  function closeModal() {
    modal.classList.add('hidden'); modal.classList.remove('flex');
    document.body.style.overflow = ''; document.body.classList.remove('modal-open'); if (last && last.focus) last.focus();
  }
  var set = function (id, t) { var e = el(id); if (e) e.textContent = t; };
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var results = {}, firstBad = null;
    FIELDS.forEach(function (f) { touched[f.id] = true; var r = validate(f, true); results[f.id] = r; if (!r.ok && !firstBad) firstBad = el(f.id); });
    if (firstBad) { firstBad.focus(); if (firstBad.scrollIntoView) firstBad.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    var code = 'EV-' + new Date().getFullYear() + '-' + String(Math.floor(1000 + Math.random() * 9000));
    set('ticket-attendee-name', results['reg-name'].value);
    set('ticket-attendee-doc', 'C.I./RIF ' + results['reg-doc'].value);
    set('ticket-attendee-state', results['reg-state'].value);
    set('ticket-attendee-email', results['reg-email'].value);
    set('ticket-attendee-company', results['reg-company'].value || 'Emprendedor / Particular');
    set('ticket-pass-type', (window.SITE && window.SITE.pagosActivos && el('reg-plan')) ? el('reg-plan').options[el('reg-plan').selectedIndex].text.split(' (')[0] : 'Cupo gratuito');
    set('ticket-code', code);
    openModal();
  });
  closeBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal.classList.contains('flex')) closeModal(); });
  var pr = document.getElementById('print-ticket-btn'); if (pr) pr.addEventListener('click', function () { window.print(); });
  [].forEach.call(document.querySelectorAll('.select-plan-btn'), function (b) {
    b.addEventListener('click', function () { var plan = el('reg-plan'); if (plan && b.dataset.plan) plan.value = b.dataset.plan; var t = el('registro'); if (t) t.scrollIntoView(); });
  });
})();
