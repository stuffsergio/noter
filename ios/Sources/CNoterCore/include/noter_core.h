#ifndef NOTER_CORE_H
#define NOTER_CORE_H

/* generado por cbindgen; no editar a mano */

#include <stdarg.h>
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#include <stdlib.h>

/**
 * Longitud máxima del título tras recortar espacios, igual que el contrato de la API.
 */
#define MAX_DOCUMENT_TITLE_CHARS 100

/**
 * Título por defecto. El puntero es estático: no hay que liberarlo.
 */
const char *noter_default_document_title(void);

/**
 * Normaliza un título. El resultado se libera con noter_string_free.
 */
char *noter_normalize_document_title(const char *title);

/**
 * `true` si el título cumple el contrato de la API.
 */
bool noter_is_valid_document_title(const char *title);

/**
 * Recuento de palabras del texto de una nota.
 */
uint32_t noter_count_words(const char *text);

/**
 * Libera una cadena devuelta por este crate.
 */
void noter_string_free(char *ptr);

#endif  /* NOTER_CORE_H */
