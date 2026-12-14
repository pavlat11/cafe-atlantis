/* Přihlášení do administrace a režimu úprav webu.
   UKÁZKA: heslo se kontroluje přímo v prohlížeči, takže NEJDE o skutečné zabezpečení (kdokoli si ho v kódu přečte).
   V OSTRÉ VERZI (PHP): isLoggedIn() se ptá serveru (PHP session), login() posílá heslo na server (POST /login.php,
   heslo uložené jako password_hash), logout() ruší session. Zbytek webu používá jen tyto tři funkce, stačí přepsat tento soubor. */
window.CA_AUTH = (function () {
  'use strict';
  var KEY = 'ca_auth_ok', DEMO_PASSWORD = 'atlantis';
  function isLoggedIn() { try { return sessionStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  function login(pw) { if (pw === DEMO_PASSWORD) { try { sessionStorage.setItem(KEY, '1'); } catch (e) { return false; } return true; } return false; }
  function logout() { try { sessionStorage.removeItem(KEY); } catch (e) {} }
  return { isLoggedIn: isLoggedIn, login: login, logout: logout, DEMO_PASSWORD: DEMO_PASSWORD };
})();
