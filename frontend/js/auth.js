function showAlert(msg, type) {
  const el = document.getElementById('alert');
  el.textContent = msg;
  el.className = 'alert alert-' + (type || 'error');
}

function showRegister() {
  document.getElementById('loginForm').style.display = 'none';
  document.getElementById('registerForm').style.display = 'block';
  document.getElementById('alert').className = 'alert';
}

function showLogin() {
  document.getElementById('loginForm').style.display = 'block';
  document.getElementById('registerForm').style.display = 'none';
  document.getElementById('alert').className = 'alert';
}

function togglePass(id) {
  const i = document.getElementById(id);
  i.type = i.type === 'password' ? 'text' : 'password';
}

document.getElementById('loginForm').addEventListener('submit', function(e) {
  e.preventDefault();
  var btn = e.target.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.textContent = 'جاري تسجيل الدخول...';

  try {
    var result = window.__mock.login(
      document.getElementById('loginEmail').value,
      document.getElementById('loginPassword').value
    );

    if (result.error) {
      showAlert(result.error);
      btn.disabled = false;
      btn.textContent = 'تسجيل الدخول';
      return;
    }

    localStorage.setItem('token', result.token);
    localStorage.setItem('vendor', JSON.stringify(result.vendor));
    localStorage.setItem('user', JSON.stringify(result.user));
    window.location.href = 'dashboard.html';
  } catch (err) {
    showAlert('حدث خطأ: ' + err.message);
    btn.disabled = false;
    btn.textContent = 'تسجيل الدخول';
  }
});

document.getElementById('registerForm').addEventListener('submit', function(e) {
  e.preventDefault();
  var btn = e.target.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.textContent = 'جاري التسجيل...';

  try {
    var result = window.__mock.register({
      companyName: document.getElementById('regCompany').value,
      email: document.getElementById('regEmail').value,
      password: document.getElementById('regPassword').value,
      commercialRegistration: document.getElementById('regCR').value,
      taxNumber: document.getElementById('regTax').value,
      phone: document.getElementById('regPhone').value,
    });

    if (result.error) {
      showAlert(result.error);
      btn.disabled = false;
      btn.textContent = 'تسجيل حساب جديد';
      return;
    }

    localStorage.setItem('token', result.token);
    localStorage.setItem('vendor', JSON.stringify(result.vendor));
    localStorage.setItem('user', JSON.stringify(result.user));
    window.location.href = 'dashboard.html';
  } catch (err) {
    showAlert('حدث خطأ: ' + err.message);
    btn.disabled = false;
    btn.textContent = 'تسجيل حساب جديد';
  }
});

if (localStorage.getItem('token')) {
  window.location.href = 'dashboard.html';
}
