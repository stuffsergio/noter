#include "noter_core.h"

/* SwiftPM necesita al menos un archivo C en el target. La implementación real
   vive en libnoter_core.a, compilada desde crates/noter-core. */
void noter_core_shim(void) {}
