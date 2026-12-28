const titles = new Map([
  [
    "residencia exclusiva en tetelpan | espacios monumentales, privacidad y estilo clásico",
    "Residencia en Tetelpan con espacios amplios y estilo clásico"
  ],
  [
    "venta departamento amplio, iluminado a pasos de av de las fuentes, tecamachalco",
    "Departamento en venta a pasos de Av. de las Fuentes, Tecamachalco"
  ],
  [
    "frente al monumento a la revolución: depa amueblado de 55 m² listo para habitar",
    "Departamento amueblado de 55 m² frente al Monumento a la Revolución"
  ],
  [
    "venta de departamento amueblado a pasos de reforma con 2 estacionamientos fijos",
    "Departamento amueblado en venta cerca de Reforma con dos estacionamientos fijos"
  ],
  [
    "vendo departamento en amores, del valle centro",
    "Departamento en venta en Amores, Del Valle Centro"
  ],
  [
    "venta casa con retorno de inversion inmediato alcaldia benito juarez, cdmx.",
    "Casa en venta con retorno de inversión inmediato en Benito Juárez, CDMX"
  ]
]);
export function displayTitle(value){
 const title=String(value??"").trim().replace(/\s+/g," ");
 return titles.get(title.toLowerCase()) || title;
}
