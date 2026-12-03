// Light or dark theme: follows the system until the visitor picks one, then remembers it.
(function () {
  var KEY = 'theme'
  var root = document.documentElement
  var system = window.matchMedia('(prefers-color-scheme: dark)')

  function saved() {
    try {
      var value = localStorage.getItem(KEY)
      return value === 'light' || value === 'dark' ? value : null
    } catch (e) {
      return null
    }
  }

  function current() {
    return saved() || (system.matches ? 'dark' : 'light')
  }

  // Pictures with a dark version use a media query; point them at the chosen theme instead.
  function syncPictures(theme) {
    document.querySelectorAll('picture source[data-dark]').forEach(function (source) {
      source.media = theme === 'dark' ? 'all' : 'not all'
    })
  }

  function render() {
    var theme = current()
    var button = document.querySelector('.theme-toggle')
    syncPictures(theme)
    if (!button) return
    var label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
    button.setAttribute('aria-label', label)
    button.title = label
    button.dataset.theme = theme
  }

  var initial = saved()
  if (initial) root.dataset.theme = initial

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('picture source[media*="prefers-color-scheme: dark"]').forEach(function (s) {
      s.setAttribute('data-dark', '')
    })
    render()
    var button = document.querySelector('.theme-toggle')
    if (button)
      button.addEventListener('click', function () {
        var theme = current() === 'dark' ? 'light' : 'dark'
        root.dataset.theme = theme
        try {
          localStorage.setItem(KEY, theme)
        } catch (e) {}
        render()
      })
  })

  system.addEventListener('change', function () {
    if (!saved()) render()
  })
})()
