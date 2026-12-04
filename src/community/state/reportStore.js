const STORAGE_KEY = 'jaldrishti.community.demoReports.v1';

export function loadLocalReports() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    const parsed = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalReports(reports) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
    return true;
  } catch {
    return false;
  }
}

export function loadChecklist() {
  try {
    const stored = window.localStorage.getItem('jaldrishti.community.demoChecklist.v1');
    return stored ? JSON.parse(stored) : {};
  } catch {
    return {};
  }
}

export function saveChecklist(checklist) {
  try {
    window.localStorage.setItem('jaldrishti.community.demoChecklist.v1', JSON.stringify(checklist));
    return true;
  } catch {
    return false;
  }
}

export function loadSavedGuides() {
  try {
    const stored = window.localStorage.getItem('jaldrishti.community.savedGuides.v1');
    const parsed = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSavedGuides(guides) {
  try {
    window.localStorage.setItem('jaldrishti.community.savedGuides.v1', JSON.stringify(guides));
    return true;
  } catch {
    return false;
  }
}
