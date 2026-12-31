(() => {
  'use strict';

  const SUPABASE_URL = 'https://fqvaarnlpkaobppfedsx.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_8OL6h4wn2a8OlW7JWC3T2Q_Ll-xTIA8';

  const TOKEN_KEY = 'alw_token_v1';
  const MY_WISH_KEY = 'alw_my_wish_v1';
  const AMBIENT_VOLUME = 0.16;

  const GARLAND_LIGHTS = [
    { x: 50, y: 16 }, { x: 47, y: 20 }, { x: 53, y: 22 },
    { x: 43, y: 27 }, { x: 49, y: 30 }, { x: 56, y: 31 },
    { x: 39, y: 36 }, { x: 46, y: 39 }, { x: 54, y: 40 }, { x: 61, y: 38 },
    { x: 35, y: 46 }, { x: 42, y: 49 }, { x: 50, y: 50 }, { x: 58, y: 49 }, { x: 65, y: 47 },
    { x: 31, y: 56 }, { x: 39, y: 59 }, { x: 47, y: 60 }, { x: 56, y: 60 }, { x: 64, y: 58 }, { x: 70, y: 56 },
    { x: 27, y: 67 }, { x: 35, y: 70 }, { x: 44, y: 71 }, { x: 53, y: 71 }, { x: 62, y: 70 }, { x: 71, y: 67 },
    { x: 23, y: 78 }, { x: 32, y: 81 }, { x: 42, y: 82 }, { x: 52, y: 82 }, { x: 62, y: 81 }, { x: 73, y: 78 },
  ];

  const SLOTS = [
    { x: 50, y: 21 }, { x: 45, y: 26 }, { x: 55, y: 27 },
    { x: 41, y: 32 }, { x: 50, y: 33 }, { x: 59, y: 32 },
    { x: 37, y: 38 }, { x: 46, y: 39 }, { x: 55, y: 39 }, { x: 63, y: 38 },
    { x: 33, y: 45 }, { x: 42, y: 46 }, { x: 51, y: 46 }, { x: 60, y: 46 }, { x: 68, y: 45 },
    { x: 29, y: 52 }, { x: 38, y: 53 }, { x: 47, y: 54 }, { x: 56, y: 54 }, { x: 65, y: 53 }, { x: 72, y: 52 },
    { x: 25, y: 60 }, { x: 34, y: 61 }, { x: 43, y: 62 }, { x: 52, y: 62 }, { x: 61, y: 62 }, { x: 70, y: 61 }, { x: 76, y: 60 },
    { x: 21, y: 68 }, { x: 30, y: 69 }, { x: 39, y: 70 }, { x: 48, y: 70 }, { x: 57, y: 70 }, { x: 66, y: 70 }, { x: 75, y: 69 }, { x: 80, y: 68 },
    { x: 18, y: 76 }, { x: 27, y: 77 }, { x: 36, y: 78 }, { x: 45, y: 78 }, { x: 54, y: 78 }, { x: 63, y: 78 }, { x: 72, y: 77 }, { x: 81, y: 76 },
    { x: 24, y: 83 }, { x: 34, y: 84 }, { x: 43, y: 84 }, { x: 51, y: 85 }, { x: 59, y: 84 }, { x: 68, y: 84 }, { x: 77, y: 83 },
  ];

  const PRIVATE_SLOTS = [
    { x: 24, y: 62 }, { x: 76, y: 62 }, { x: 32, y: 74 }, { x: 69, y: 75 },
    { x: 20, y: 83 }, { x: 80, y: 82 }, { x: 44, y: 68 }, { x: 56, y: 69 },
    { x: 39, y: 79 }, { x: 61, y: 79 }, { x: 50, y: 85 }, { x: 29, y: 57 },
    { x: 71, y: 57 }, { x: 62, y: 86 },
  ];

  let wishes = [];
  let privateCount = 0;
  let isPublicChoice = true;
  let toastTimer = null;
  let confirmTimer = null;
  let activeConfirmBtn = null;
  let recentWishId = null;

  const reduceMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-visible'), 3200);
  }

  function resetDeleteConfirm() {
    clearTimeout(confirmTimer);
    if (activeConfirmBtn) {
      activeConfirmBtn.classList.remove('is-confirming');
      activeConfirmBtn.textContent = activeConfirmBtn.dataset.label || '';
      activeConfirmBtn = null;
    }
  }

  function openBackdrop(el) {
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
  }

  function closeBackdrop(el) {
    el.classList.remove('is-open');
    el.setAttribute('aria-hidden', 'true');
    resetDeleteConfirm();
  }

  function readMyWish() {
    try {
      const raw = localStorage.getItem(MY_WISH_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveMyWish(wish) {
    try {
      if (wish) localStorage.setItem(MY_WISH_KEY, JSON.stringify(wish));
      else localStorage.removeItem(MY_WISH_KEY);
    } catch {}
  }

  function isMyWish(wish) {
    const mine = readMyWish();
    return Boolean(mine && wish && mine.id && wish.id && mine.id === wish.id);
  }

  // =========================================================
  // AUTO-PLAY QUIET MUSIC + DISCREET ORNAMENT SYNC
  // =========================================================
  function setupAutoMusic() {
    const audio = document.getElementById('bg-music');
    const soundBtn = document.getElementById('sound-btn');
    if (!audio) return;

    audio.loop = true;
    audio.volume = AMBIENT_VOLUME;

    let userMuted = false;

    const syncSoundUI = () => {
      if (!soundBtn) return;
      const isOn = !audio.paused && !userMuted;
      soundBtn.classList.toggle('is-on', isOn);
      soundBtn.setAttribute('aria-pressed', String(isOn));
    };

    const tryPlay = () => {
      if (userMuted) return;
      audio.volume = AMBIENT_VOLUME;
      const p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          syncSoundUI();
          cleanup();
        }).catch(() => {});
      }
    };

    const events = ['pointerdown', 'touchstart', 'click', 'scroll', 'keydown'];

    const onGesture = () => {
      if (!userMuted) tryPlay();
    };

    const cleanup = () => {
      events.forEach((evt) => window.removeEventListener(evt, onGesture, true));
    };

    tryPlay();
    events.forEach((evt) =>
      window.addEventListener(evt, onGesture, { capture: true, passive: true })
    );

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && audio.paused && !userMuted) tryPlay();
    });

    audio.addEventListener('canplay', () => {
      if (audio.paused && !userMuted) tryPlay();
    }, { once: true });

    if (soundBtn) {
      soundBtn.addEventListener('click', () => {
        if (!audio.paused && !userMuted) {
          userMuted = true;
          audio.pause();
          syncSoundUI();
        } else {
          userMuted = false;
          audio.volume = AMBIENT_VOLUME;
          audio.play().then(syncSoundUI).catch(syncSoundUI);
        }
      });
    }

    syncSoundUI();
  }

  // =========================================================
  // AMBIENT SNOW
  // =========================================================
  function startSnow() {
    const canvas = document.getElementById('snow');
    if (!canvas || reduceMotion()) return;
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, DPR = 1, flakes = [], raf = null;

    function resize() {
      DPR = Math.min(window.devicePixelRatio || 1, 1.5);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.floor(W * DPR);
      canvas.height = Math.floor(H * DPR);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      const count = W < 640 ? 22 : 34;
      flakes = Array.from({ length: count }, (_, i) => {
        const depth = i % 3;
        return {
          x: Math.random() * W,
          y: Math.random() * H,
          r: depth === 0 ? 0.65 + Math.random() * 0.55 : 1.0 + Math.random() * 0.85,
          vy: depth === 0 ? 12 + Math.random() * 14 : 22 + Math.random() * 20,
          drift: Math.random() * Math.PI * 2,
          alpha: depth === 0 ? 0.12 + Math.random() * 0.15 : 0.18 + Math.random() * 0.22,
        };
      });
    }

    let last = performance.now();
    function tick(now) {
      raf = requestAnimationFrame(tick);
      if (document.hidden) {
        last = now;
        return;
      }
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      ctx.clearRect(0, 0, W, H);
      for (const f of flakes) {
        f.drift += 1.4 * dt;
        f.y += f.vy * dt;
        f.x += Math.sin(f.drift) * 8 * dt;
        if (f.y > H + 6) {
          f.y = -6;
          f.x = Math.random() * W;
        }
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(244,237,224,${f.alpha.toFixed(2)})`;
        ctx.fill();
      }
    }

    resize();
    raf = requestAnimationFrame(tick);
    window.addEventListener('resize', resize);
  }

  // =========================================================
  // TREE LAYER RENDERING
  // =========================================================
  function drawTreeLayer() {
    const layer = document.getElementById('tree-layer');
    if (!layer) return;
    layer.innerHTML = '';

    const star = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    star.setAttribute('viewBox', '0 0 32 32');
    star.setAttribute('class', 'apex-star');
    star.setAttribute('aria-hidden', 'true');
    star.innerHTML =
      '<path d="M16 2.5L18.6 13.4L29.5 16L18.6 18.6L16 29.5L13.4 18.6L2.5 16L13.4 13.4Z" fill="#F3CC84"/>' +
      '<circle cx="16" cy="16" r="2.2" fill="#FFF7E4"/>';
    layer.appendChild(star);

    GARLAND_LIGHTS.forEach((p, i) => {
      const dot = document.createElement('span');
      dot.className = 'tree-light' + (i % 5 === 0 ? ' is-bright' : '');
      dot.style.left = `${p.x}%`;
      dot.style.top = `${p.y}%`;
      dot.style.setProperty('--w', `${(3.4 + (i % 3) * 0.6).toFixed(1)}px`);
      dot.style.setProperty('--dur', `${(3.8 + (i % 5) * 0.55).toFixed(1)}s`);
      dot.style.setProperty('--delay', `${((i * 0.47) % 4.5).toFixed(1)}s`);
      layer.appendChild(dot);
    });

    const privateShown = Math.min(privateCount, PRIVATE_SLOTS.length);
    for (let i = 0; i < privateShown; i++) {
      const pos = PRIVATE_SLOTS[i];
      const dot = document.createElement('span');
      dot.className = 'priv-dot';
      dot.setAttribute('aria-hidden', 'true');
      dot.style.left = `${pos.x}%`;
      dot.style.top = `${pos.y}%`;
      dot.style.setProperty('--dur', `${(4.6 + (i % 4) * 0.6).toFixed(1)}s`);
      dot.style.setProperty('--delay', `${(i * 0.45).toFixed(1)}s`);
      layer.appendChild(dot);
    }

    wishes.forEach((wish, i) => {
      let pos;
      if (i < SLOTS.length) {
        pos = SLOTS[i];
      } else {
        const row = i - SLOTS.length;
        pos = {
          x: 23 + ((row * 37) % 55),
          y: 30 + ((row * 23) % 52),
        };
      }

      const mine = isMyWish(wish);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'orn-btn' + (mine ? ' is-mine' : '') + (wish.id === recentWishId ? ' is-settling' : '');
      btn.dataset.wishId = wish.id || '';
      btn.style.left = `${pos.x}%`;
      btn.style.top = `${pos.y}%`;
      btn.style.setProperty('--size', `${i >= 34 ? 22 : 26}px`);
      btn.style.setProperty('--sway-dur', `${(4.6 + (i % 5) * 0.55).toFixed(2)}s`);
      btn.style.setProperty('--sway-delay', `${-((i * 0.7) % 4).toFixed(2)}s`);
      btn.setAttribute('aria-label', mine ? 'اقرأ أمنيتك' : 'اقرأ الأمنية');

      const img = document.createElement('img');
      img.src = 'Image/ball.png';
      img.alt = '';
      btn.appendChild(img);
      btn.addEventListener('click', () => openWish(wish));
      layer.appendChild(btn);
    });
  }

  // =========================================================
  // SUPABASE INTEGRATION (Preserved)
  // =========================================================
  function getToken() {
    try {
      const saved = localStorage.getItem(TOKEN_KEY);
      if (saved && /^[0-9a-f-]{36}$/i.test(saved)) return saved;
      const id = crypto.randomUUID
        ? crypto.randomUUID()
        : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
            const r = (Math.random() * 16) | 0;
            return (c === 'x' ? r : (r & 3) | 8).toString(16);
          });
      localStorage.setItem(TOKEN_KEY, id);
      return id;
    } catch {
      return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        return (c === 'x' ? r : (r & 3) | 8).toString(16);
      });
    }
  }

  function sbHeaders(prefer) {
    const h = { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' };
    if (SUPABASE_KEY.startsWith('eyJ')) h.Authorization = `Bearer ${SUPABASE_KEY}`;
    if (prefer) h.Prefer = prefer;
    return h;
  }

  async function loadWishes() {
    try {
      const [wRes, sRes, mRes] = await Promise.all([
        fetch(
          `${SUPABASE_URL}/rest/v1/wishes?select=id,display_name,wish_text,is_anonymous,created_at&is_public=eq.true&order=created_at.asc`,
          { headers: sbHeaders() }
        ),
        fetch(`${SUPABASE_URL}/rest/v1/rpc/get_wish_stats`, {
          method: 'POST',
          headers: sbHeaders(),
          body: '{}',
        }),
        fetch(`${SUPABASE_URL}/rest/v1/rpc/get_my_wish`, {
          method: 'POST',
          headers: sbHeaders(),
          body: JSON.stringify({ p_token: getToken() }),
        }),
      ]);

      if (wRes.ok) {
        const data = await wRes.json();
        wishes = Array.isArray(data) ? data : [];
      }
      if (sRes.ok) {
        const rows = await sRes.json();
        const row = Array.isArray(rows) ? rows[0] : rows;
        privateCount = Number(row?.private_count ?? 0);
      }
      if (mRes.ok) {
        const rows = await mRes.json();
        const mine = Array.isArray(rows) ? rows[0] : rows;
        saveMyWish(mine && mine.id ? mine : null);
      }
      syncMainButton();
      drawTreeLayer();
    } catch {}
  }

  // =========================================================
  // UI & ARABIC PAPER WISH CARD
  // =========================================================
  const openFormBtn = document.getElementById('open-form-btn');
  const formBackdrop = document.getElementById('form-backdrop');
  const wishBackdrop = document.getElementById('wish-backdrop');
  const formHeading = document.getElementById('form-heading');
  const formSubtitle = document.getElementById('form-subtitle');
  const nameField = document.getElementById('name-field');
  const nameInput = document.getElementById('name-input');
  const anonCheck = document.getElementById('anon-check');
  const wishInput = document.getElementById('wish-input');
  const charCounter = document.getElementById('char-counter');
  const formError = document.getElementById('form-error');
  const submitBtn = document.getElementById('submit-btn');
  const deleteBtn = document.getElementById('delete-btn');
  const wishOwnerActions = document.getElementById('wish-owner-actions');
  const modalEditBtn = document.getElementById('modal-edit-btn');
  const modalDeleteBtn = document.getElementById('modal-delete-btn');

  function syncMainButton() {
    if (!openFormBtn) return;
    openFormBtn.textContent = readMyWish() ? 'عدّل أمنيتك' : 'شنو امنيتك؟ اكتبها';
  }

  function syncAnonUI() {
    const isAnon = Boolean(anonCheck.checked);
    nameInput.disabled = isAnon;
    nameField.classList.toggle('is-collapsed', isAnon);
  }

  function syncPrivacyButtons(pub) {
    isPublicChoice = Boolean(pub);
    document.querySelectorAll('.priv-btn').forEach((b) => {
      b.classList.toggle('is-active', (b.dataset.public === 'true') === isPublicChoice);
    });
    if (submitBtn && !submitBtn.disabled) {
      submitBtn.textContent = isPublicChoice ? 'علّگها على الشجرة' : 'احفظ أمنيتك خاصة';
    }
  }

  function updateCounter() {
    charCounter.textContent = `${wishInput.value.length} / 300`;
  }

  function openForm() {
    resetDeleteConfirm();
    formError.hidden = true;
    const mine = readMyWish();

    formHeading.textContent = mine ? 'عدّل أمنيتك' : 'شنو امنيتك لسنة 2027 ؟';
    formSubtitle.textContent = mine
      ? 'حط امنيك للعام الجديد.'
      : 'لا تحاول تلفت نظر غيرك، اكتب حلمك حتلو چان بسيط';

    if (mine) {
      nameInput.value = mine.display_name || '';
      anonCheck.checked = Boolean(mine.is_anonymous);
      wishInput.value = mine.wish_text || '';
      syncPrivacyButtons(mine.is_public !== false);
      deleteBtn.hidden = false;
      deleteBtn.textContent = 'احذف امنيتي';
    } else {
      nameInput.value = '';
      anonCheck.checked = true;
      wishInput.value = '';
      syncPrivacyButtons(true);
      deleteBtn.hidden = true;
    }

    syncAnonUI();
    updateCounter();
    openBackdrop(formBackdrop);
    setTimeout(() => wishInput.focus(), 180);
  }

  function openWish(wish) {
    resetDeleteConfirm();
    document.getElementById('wish-heading').textContent = `"${wish.wish_text}"`;
    const author = !wish.is_anonymous && wish.display_name ? wish.display_name : 'مجهول';
    document.getElementById('wish-author').textContent = `— ${author}`;
    wishOwnerActions.hidden = !isMyWish(wish);
    openBackdrop(wishBackdrop);
  }

  async function handleDeleteClick(triggerBtn, fromModal) {
    if (!triggerBtn.classList.contains('is-confirming')) {
      resetDeleteConfirm();
      triggerBtn.dataset.label = triggerBtn.textContent;
      triggerBtn.classList.add('is-confirming');
      triggerBtn.textContent = 'متأكد؟';
      activeConfirmBtn = triggerBtn;
      confirmTimer = setTimeout(resetDeleteConfirm, 4000);
      return;
    }

    const originalLabel = triggerBtn.dataset.label || triggerBtn.textContent;
    resetDeleteConfirm();
    formError.hidden = true;
    submitBtn.disabled = true;
    deleteBtn.disabled = true;
    modalDeleteBtn.disabled = true;
    triggerBtn.textContent = 'جارٍ الحذف...';

    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/delete_my_wish`, {
        method: 'POST',
        headers: sbHeaders(),
        body: JSON.stringify({ p_token: getToken() }),
      });
      if (!res.ok) throw new Error('delete failed');

      saveMyWish(null);
      syncMainButton();
      closeBackdrop(formBackdrop);
      closeBackdrop(wishBackdrop);
      showToast('تمت إزالة الأمنية');
      await loadWishes();
    } catch {
      if (fromModal) showToast('تعذّر حذف الأمنية');
      else {
        formError.textContent = 'ما انحذفت، حاول مرة ثانية';
        formError.hidden = false;
      }
    } finally {
      submitBtn.disabled = false;
      deleteBtn.disabled = false;
      modalDeleteBtn.disabled = false;
      triggerBtn.textContent = originalLabel;
      syncPrivacyButtons(isPublicChoice);
    }
  }

  openFormBtn.addEventListener('click', openForm);
  document.getElementById('close-form-btn').addEventListener('click', () => closeBackdrop(formBackdrop));
  document.getElementById('close-wish-btn').addEventListener('click', () => closeBackdrop(wishBackdrop));

  modalEditBtn.addEventListener('click', () => {
    closeBackdrop(wishBackdrop);
    setTimeout(openForm, 150);
  });
  modalDeleteBtn.addEventListener('click', () => handleDeleteClick(modalDeleteBtn, true));
  deleteBtn.addEventListener('click', () => handleDeleteClick(deleteBtn, false));

  [formBackdrop, wishBackdrop].forEach((bd) => {
    bd.addEventListener('click', (e) => {
      if (e.target === bd) closeBackdrop(bd);
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeBackdrop(formBackdrop);
      closeBackdrop(wishBackdrop);
    }
  });

  anonCheck.addEventListener('change', () => {
    syncAnonUI();
    formError.hidden = true;
  });

  wishInput.addEventListener('input', () => {
    updateCounter();
    formError.hidden = true;
  });

  document.querySelectorAll('.priv-btn').forEach((btn) => {
    btn.addEventListener('click', () => syncPrivacyButtons(btn.dataset.public === 'true'));
  });

  // Submit
  document.getElementById('wish-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    resetDeleteConfirm();
    formError.hidden = true;

    const text = wishInput.value.trim();
    if (!text) {
      formError.textContent = 'اكتب أمنيتك أول شي.';
      formError.hidden = false;
      return;
    }
    if (text.length < 3) {
      formError.textContent = 'ضيف تفاصيلك الخاصة';
      formError.hidden = false;
      return;
    }

    const rawName = nameInput.value.trim();
    const isAnon = Boolean(anonCheck.checked || !rawName);
    const payload = {
      display_name: isAnon ? null : rawName.slice(0, 40),
      wish_text: text.slice(0, 300),
      is_anonymous: isAnon,
      is_public: isPublicChoice,
    };

    const existing = readMyWish();
    const isEditing = Boolean(existing);
    submitBtn.disabled = true;
    deleteBtn.disabled = true;
    submitBtn.textContent = isEditing ? 'اصبر..' : 'جاي تتعلگ ';

    try {
      if (isEditing) {
        const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/update_my_wish`, {
          method: 'POST',
          headers: sbHeaders(),
          body: JSON.stringify({
            p_token: getToken(),
            p_display_name: payload.display_name,
            p_wish_text: payload.wish_text,
            p_is_anonymous: payload.is_anonymous,
            p_is_public: payload.is_public,
          }),
        });
        if (!res.ok) throw new Error('update failed');
        const updated = await res.json();
        if (!updated) {
          saveMyWish(null);
          syncMainButton();
          deleteBtn.hidden = true;
          formError.textContent = 'ما لگيت امنيتك، ضيف وحدة جديدة';
          formError.hidden = false;
          return;
        }
      } else {
        const res = await fetch(`${SUPABASE_URL}/rest/v1/wishes`, {
          method: 'POST',
          headers: sbHeaders('return=minimal'),
          body: JSON.stringify({
            ...payload,
            category: 'Other',
            submission_token: getToken(),
          }),
        });
        if (res.status === 409) {
          await loadWishes();
          formError.textContent = 'مو كاتب وحدة بعد شكو، إذا تريد تگدر تعدلها لو تحذفها وتكتب وحدة جديدة';
          formError.hidden = false;
          return;
        }
        if (!res.ok) throw new Error('insert failed');
      }

      saveMyWish({ ...(existing || {}), ...payload });
      syncMainButton();
      closeBackdrop(formBackdrop);
      await loadWishes();

      if (payload.is_public) {
        const mine = readMyWish();
        if (mine && mine.id) {
          recentWishId = mine.id;
          drawTreeLayer();
          setTimeout(() => {
            recentWishId = null;
            document.querySelectorAll('.orn-btn.is-settling').forEach((b) => b.classList.remove('is-settling'));
          }, 1400);
        }
        showToast(isEditing ? 'تم الحفظ.' : 'متحققة إن شاء الله');
      } else {
        showToast(isEditing ? 'تحدثت' : 'انحفظت');
      }
    } catch {
      formError.textContent = 'ما انحفظت، حاول مرة ثانية.';
      formError.hidden = false;
    } finally {
      submitBtn.disabled = false;
      deleteBtn.disabled = false;
      syncPrivacyButtons(isPublicChoice);
    }
  });

  // BOOT
  drawTreeLayer();
  startSnow();
  setupAutoMusic();
  syncMainButton();
  syncAnonUI();
  syncPrivacyButtons(true);
  loadWishes();

  setInterval(() => {
    if (!document.hidden) loadWishes();
  }, 25000);
})();