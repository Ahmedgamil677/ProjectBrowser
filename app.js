// app.js - Bootstrap-only modal implementation
// Endpoints assumed:
// GET  /api/projects
// GET  /api/projects/{id}
// POST /api/feedback  -> { projectId, name, comment }

(() => {
    const api = {
        projects: '/api/projects',
        feedback: '/api/feedback'
    };

    // Helpers
    function el(tag, attrs = {}, children = []) {
        const e = document.createElement(tag);
        for (const [k, v] of Object.entries(attrs)) {
            if (k === 'class') e.className = v;
            else if (k === 'dataset') {
                for (const [d, val] of Object.entries(v)) e.dataset[d] = val;
            } else if (k.startsWith('on') && typeof v === 'function') {
                e.addEventListener(k.slice(2), v);
            } else {
                e.setAttribute(k, v);
            }
        }
        for (const c of children) {
            if (typeof c === 'string') e.appendChild(document.createTextNode(c));
            else if (c instanceof Node) e.appendChild(c);
        }
        return e;
    }

    function fmtDate(iso) {
        try { return new Date(iso).toLocaleString(); } catch { return iso; }
    }

    // DOM refs
    const projectsContainer = document.getElementById('projects');
    const projectDetail = document.getElementById('projectDetail');
    const feedbackForm = document.getElementById('feedbackForm');
    const feedbackMessage = document.getElementById('feedbackMessage');
    const nameField = document.getElementById('name');
    const commentField = document.getElementById('comment');

    // Bootstrap Modal instance
    const modalEl = document.getElementById('projectModal');
    let bsModal = null;
    if (!modalEl) {
        console.error('Modal element with id "projectModal" not found. Ensure your HTML matches the provided template.');
    } else if (typeof bootstrap === 'undefined') {
        console.error('Bootstrap JS not loaded. Ensure bootstrap.bundle.js is included.');
    } else {
        bsModal = new bootstrap.Modal(modalEl, { backdrop: true, keyboard: true });
    }

    let currentProjectId = null;

    // Render projects as Bootstrap grid cards
    function renderProjects(projects) {
        if (!projectsContainer) return;
        projectsContainer.innerHTML = '';
        projects.forEach(p => {
            const col = el('div', { class: 'col-12 col-sm-6 col-md-4' }, [
                el('div', { class: 'card h-100 text-bg-dark border-0 p-3' }, [
                    el('div', { class: 'card-body d-flex flex-column p-0' }, [
                        el('h5', { class: 'card-title h6 mb-1' }, [p.title]),
                        el('p', { class: 'card-text text-muted small mb-2' }, [p.shortDescription]),
                        el('div', { class: 'mb-2' }, (Array.isArray(p.tags) ? p.tags.map(t => el('span', { class: 'badge bg-secondary me-1 small' }, [t])) : [])),
                        el('div', { class: 'mt-auto d-flex gap-2' }, [
                            el('button', { class: 'btn btn-link p-0', onClick: () => openModal(p.id) }, ['View & Feedback']),
                            p.link ? el('a', { class: 'btn btn-sm btn-outline-light ms-auto', href: p.link, target: '_blank' }, ['Open']) : null
                        ])
                    ])
                ])
            ]);
            projectsContainer.appendChild(col);
        });
    }

    async function loadProjects() {
        try {
            const res = await fetch(api.projects);
            if (!res.ok) throw new Error(`Failed to fetch projects (${res.status})`);
            const projects = await res.json();
            renderProjects(projects);
        } catch (err) {
            console.error(err);
            if (projectsContainer) projectsContainer.innerHTML = '<div class="text-danger">Failed to load projects. See console.</div>';
        }
    }

    // Render project detail + feedbacks inside modal
    function populateModal(p) {
        currentProjectId = p.id;
        projectDetail.innerHTML = '';

        const title = el('h5', { class: 'mb-1' }, [p.title]);
        const desc = el('p', { class: 'text-muted small' }, [p.shortDescription]);

        const tagsWrap = el('div', { class: 'mb-2' }, []);
        if (Array.isArray(p.tags)) p.tags.forEach(t => tagsWrap.appendChild(el('span', { class: 'badge bg-secondary me-1 small' }, [t])));

        const fbHeading = el('h6', { class: 'mt-3 mb-2' }, ['Feedback']);
        const fbList = el('ul', { class: 'list-unstyled small mb-0' }, []);
        if (Array.isArray(p.feedbacks) && p.feedbacks.length) {
            p.feedbacks.forEach(f => {
                const li = el('li', { class: 'mb-2' }, []);
                const nameDiv = el('div', { class: 'fw-bold' }, [f.name || 'Anonymous']);
                const dateDiv = el('div', { class: 'text-muted small' }, [fmtDate(f.createdAt || f.createdAtUtc || '')]);
                const commentDiv = el('div', {}, [f.comment]);

                // Use textContent to avoid HTML injection
                nameDiv.textContent = f.name || 'Anonymous';
                commentDiv.textContent = f.comment;

                li.appendChild(nameDiv);
                li.appendChild(dateDiv);
                li.appendChild(commentDiv);
                fbList.appendChild(li);
            });
        } else {
            fbList.appendChild(el('li', {}, ['No feedback yet — be the first!']));
        }

        projectDetail.appendChild(title);
        projectDetail.appendChild(desc);
        projectDetail.appendChild(tagsWrap);
        projectDetail.appendChild(fbHeading);
        projectDetail.appendChild(fbList);

        // Reset form UI
        if (feedbackMessage) feedbackMessage.textContent = '';
        if (nameField) nameField.value = '';
        if (commentField) commentField.value = '';
    }

    async function openModal(id) {
        try {
            const res = await fetch(`/api/projects/${id}`);
            if (!res.ok) {
                alert('Project not found');
                return;
            }
            const p = await res.json();
            populateModal(p);
            if (bsModal) bsModal.show();
        } catch (err) {
            console.error('Error opening modal', err);
            alert('Failed to open project details. See console.');
        }
    }

    async function submitFeedback(ev) {
        ev.preventDefault();
        if (!currentProjectId) {
            if (feedbackMessage) feedbackMessage.textContent = 'No project selected.';
            return;
        }
        const name = (nameField?.value || '').trim();
        const comment = (commentField?.value || '').trim();
        if (!comment) {
            if (feedbackMessage) {
                feedbackMessage.textContent = 'Please write a short comment.';
                feedbackMessage.classList.remove('text-success');
                feedbackMessage.classList.add('text-danger');
            }
            return;
        }

        const payload = { projectId: currentProjectId, name: name || null, comment };

        try {
            const submitBtn = feedbackForm.querySelector('button[type="submit"]');
            if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Sending…'; }

            const res = await fetch(api.feedback, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                // Refresh project feedbacks and render inside modal
                const updated = await (await fetch(`/api/projects/${currentProjectId}`)).json();
                populateModal(updated);
                if (feedbackMessage) {
                    feedbackMessage.textContent = 'Thanks! Your feedback was posted.';
                    feedbackMessage.classList.remove('text-danger');
                    feedbackMessage.classList.add('text-success');
                }
            } else {
                const errObj = await res.json().catch(() => ({ error: 'Failed' }));
                if (feedbackMessage) {
                    feedbackMessage.textContent = 'Failed to post: ' + (errObj?.error || res.statusText || 'Unknown');
                    feedbackMessage.classList.remove('text-success');
                    feedbackMessage.classList.add('text-danger');
                }
            }
        } catch (err) {
            console.error('Submit feedback error', err);
            if (feedbackMessage) {
                feedbackMessage.textContent = 'Network error while posting feedback.';
                feedbackMessage.classList.remove('text-success');
                feedbackMessage.classList.add('text-danger');
            }
        } finally {
            const submitBtn = feedbackForm.querySelector('button[type="submit"]');
            if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Send Feedback'; }
        }
    }

    function attachHandlers() {
        if (!feedbackForm) return;
        feedbackForm.addEventListener('submit', submitFeedback);

        // When the modal is hidden, clear currentProjectId and feedback message
        if (modalEl) {
            modalEl.addEventListener('hidden.bs.modal', () => {
                currentProjectId = null;
                if (feedbackMessage) feedbackMessage.textContent = '';
            });
        }
    }

    function init() {
        attachHandlers();
        loadProjects();
    }

    // Start when ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    // Expose openModal for compatibility with inline onclicks (if any)
    window.openModal = openModal;

})();
