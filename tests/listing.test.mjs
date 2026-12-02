import assert from 'node:assert/strict'
import {test} from 'node:test'
import {kleinanzeigenLink,readListing,suggestListingKind} from '../src/listing.mjs'

test('only individual listing links are recognized and their origin is canonicalized',()=>{
  const result=kleinanzeigenLink('https://www.ebay-kleinanzeigen.de/s-anzeige/eichen-tisch/123456789-88-40?tracking=1')
  assert.deepEqual(result,{url:'https://www.kleinanzeigen.de/s-anzeige/eichen-tisch/123456789-88-40',id:'123456789',title:'Eichen tisch'})
  assert.equal(kleinanzeigenLink('https://www.kleinanzeigen.de/s-moebel/c80'),null)
  assert.equal(kleinanzeigenLink('https://www.kleinanzeigen.de.example/s-anzeige/eichen-tisch/123456789-88-40'),null)
})

test('listing text imports only labeled measurements and an unambiguous price',()=>{
  assert.deepEqual(readListing('B/H/T: 120 × 75 × 60 cm. Preis 42,50 €').sizes,[1200,600,750])
  assert.equal(readListing('B/H/T: 120 × 75 × 60 cm. Preis 42,50 €').price,42.5)
  assert.deepEqual(readListing('120 × 75 × 60 cm').sizes,[null,null,null])
  assert.equal(readListing('120 × 75 × 60 cm').ambiguousSize,true)
  const conflict=readListing('Breite 120 cm. B × T × H: 130 × 55 × 72 cm. 50 € plus 5 € Versand.')
  assert.deepEqual(conflict.sizes,[null,550,720])
  assert.deepEqual(conflict.conflicts,[{field:'width',values:[1200,1300]}])
  assert.equal(conflict.price,null)
})


test('suggests a geometry without guessing when a listing contains different furniture types',()=>{
  assert.equal(suggestListingKind('Vintage Sideboard Eiche','Auch Sofa abzugeben'),'lowboard')
  assert.equal(suggestListingKind('Schreibtisch-Stuhl'), 'office')
  assert.equal(suggestListingKind('Esstisch und Stühle'), 'box')
  assert.equal(suggestListingKind('Sehr gut erhalten', 'Schöner Wollteppich, siehe Fotos.'), 'rug')
  assert.equal(suggestListingKind('Haushaltsauflösung', 'Breite 90 cm, Höhe 70 cm.'), 'box')
})
