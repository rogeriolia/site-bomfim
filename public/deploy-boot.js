(function () {
  var B = 'dev'
  var K = 'bomfim:site-build'
  try {
    localStorage.setItem(K, B)
  } catch (e) {}
})()