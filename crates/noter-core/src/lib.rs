//! Lógica compartida de noter.
//!
//! El frontend web y el backend siguen siendo la fuente de verdad en producción.
//! Este crate replica las reglas de título y el recuento de palabras para
//! clientes nativos (iOS) sin alterar el comportamiento actual de web ni escritorio.

use std::ffi::{CStr, CString};
use std::os::raw::c_char;
use std::ptr;

/// Título por defecto de un documento nuevo, igual que en web, API y escritorio.
pub const DEFAULT_DOCUMENT_TITLE: &str = "Sin título";

/// Longitud máxima del título tras recortar espacios, igual que el contrato de la API.
pub const MAX_DOCUMENT_TITLE_CHARS: usize = 100;

/// Recorta espacios y aplica el título por defecto o el límite de 100 caracteres.
pub fn normalize_document_title(title: &str) -> String {
    let trimmed = title.trim();
    if trimmed.is_empty() {
        return DEFAULT_DOCUMENT_TITLE.to_string();
    }
    trimmed.chars().take(MAX_DOCUMENT_TITLE_CHARS).collect()
}

/// Un título es válido si, tras recortar espacios, tiene entre 1 y 100 caracteres.
pub fn is_valid_document_title(title: &str) -> bool {
    let len = title.trim().chars().count();
    (1..=MAX_DOCUMENT_TITLE_CHARS).contains(&len)
}

/// Cuenta palabras separadas por whitespace Unicode.
pub fn count_words(text: &str) -> u32 {
    text.split_whitespace().count() as u32
}

fn cstr_to_str<'a>(ptr: *const c_char) -> &'a str {
    if ptr.is_null() {
        return "";
    }
    unsafe { CStr::from_ptr(ptr) }.to_str().unwrap_or("")
}

fn string_to_c(value: String) -> *mut c_char {
    CString::new(value)
        .map(CString::into_raw)
        .unwrap_or(ptr::null_mut())
}

/// Título por defecto. El puntero es estático: no hay que liberarlo.
#[no_mangle]
pub extern "C" fn noter_default_document_title() -> *const c_char {
    static TITLE: &[u8] = b"Sin t\xc3\xadtulo\0";
    TITLE.as_ptr() as *const c_char
}

/// Normaliza un título. El resultado se libera con `noter_string_free`.
#[no_mangle]
pub extern "C" fn noter_normalize_document_title(title: *const c_char) -> *mut c_char {
    string_to_c(normalize_document_title(cstr_to_str(title)))
}

/// `true` si el título cumple el contrato de la API.
#[no_mangle]
pub extern "C" fn noter_is_valid_document_title(title: *const c_char) -> bool {
    is_valid_document_title(cstr_to_str(title))
}

/// Recuento de palabras del texto de una nota.
#[no_mangle]
pub extern "C" fn noter_count_words(text: *const c_char) -> u32 {
    count_words(cstr_to_str(text))
}

/// Libera una cadena devuelta por este crate.
#[no_mangle]
pub extern "C" fn noter_string_free(ptr: *mut c_char) {
    if ptr.is_null() {
        return;
    }
    unsafe {
        drop(CString::from_raw(ptr));
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn empty_title_becomes_default() {
        assert_eq!(normalize_document_title("   "), "Sin título");
        assert_eq!(normalize_document_title(""), "Sin título");
    }

    #[test]
    fn title_is_trimmed_and_capped() {
        assert_eq!(normalize_document_title("  Nota  "), "Nota");
        let long = "á".repeat(120);
        assert_eq!(normalize_document_title(&long).chars().count(), 100);
    }

    #[test]
    fn validity_matches_api_contract() {
        assert!(!is_valid_document_title("   "));
        assert!(is_valid_document_title("  Hola  "));
        assert!(!is_valid_document_title(&"a".repeat(101)));
    }

    #[test]
    fn word_count_splits_on_whitespace() {
        assert_eq!(count_words("  hola   mundo\nnoter "), 3);
        assert_eq!(count_words(""), 0);
    }
}
