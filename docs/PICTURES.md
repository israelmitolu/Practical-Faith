# Pictures

Every picture here is in the public domain under
[CC0](https://creativecommons.org/publicdomain/zero/1.0/). Photos came from Wikimedia Commons,
where each one's page records its CC0 release. Paintings came from the Cleveland Museum of
Art's open access collection. They have been cropped.

Today's Unsplash and Pexels licences don't allow their files to be handed out on their own,
which a public repository does, so please don't add pictures from there.

| Picture | Title | By | From |
| ------- | ----- | -- | ---- |
| `gold-lake` | Mountain reflection | Johannes Plenio | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Beautiful_mountain_reflection_%28Unsplash%29.jpg) |
| `pink-cloud` | The Pink Cloud, 1896 | Henri-Edmond Cross | [Cleveland Museum of Art](https://clevelandart.org/art/2020.106) |
| `blue-lake` | Blue lake | Brigitta Schneiter | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Reflection_1_%28Unsplash%29.jpg) |
| `pink-rose` | Pink rose | Alisa Olaivar | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Pink_American_Rose_%28Unsplash%29.jpg) |
| `shooting-star` | Shooting star | Kristopher Roller | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Shooting_Star_Rye_%28Unsplash%29.jpg) |
| `road-to-the-sea` | The Old Road to the Sea, 1893 | William Merritt Chase | [Cleveland Museum of Art](https://clevelandart.org/art/1938.333) |
| `deep-forest` | Forest and lake | Igor Ovsyannykov | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Lake_Reflections_%28Unsplash%29.jpg) |
| `blossom` | Blossom | te chan | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Yulong_Snow_Mountain,_Lijiang,_China_%28Unsplash%29.jpg) |
| `twilight` | Twilight in the Wilderness, 1860 | Frederic Edwin Church | [Cleveland Museum of Art](https://clevelandart.org/art/1965.233) |
| `snow-dunes` | Snow | Ant Rozetsky | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Snow_mountain_in_Russia_%28Unsplash%29.jpg) |
| `turquoise` | Seton Lake | Robert Katzki | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Seton_Lake,_Canada_%28Unsplash%29.jpg) |
| `autumn-day` | Sunny Autumn Day, 1892 | George Inness | [Cleveland Museum of Art](https://clevelandart.org/art/1956.578) |
| `ripples` | Icelandic lake | Garrett Sears | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Idyllic_Icelandic_lake_%28Unsplash%29.jpg) |
| `water-lilies` | Water Lilies, 1915–26 | Claude Monet | [Cleveland Museum of Art](https://clevelandart.org/art/1960.81) |
| `mist` | Lake Oeschinen | Kimon Maritz | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Lake_Oeschinen_%28Unsplash%29.jpg) |
| `roses` | Roses in a Vase, 1890 | Pierre-Auguste Renoir | [Cleveland Museum of Art](https://clevelandart.org/art/1941.14) |
| `night-cliffs` | Yosemite under stars | Jordan McQueen | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Yosemite_cliff_under_stars_%28Unsplash%29.jpg) |
| `snow-pines` | Mountain under snow | Maximilian Wachter | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Imposing_mountain_under_snow_%28Unsplash%29.jpg) |
| `low-tide` | Low Tide at Pourville, 1882 | Claude Monet | [Cleveland Museum of Art](https://clevelandart.org/art/1947.196) |
| `evergreens` | Mountain and evergreens | Gabriel Santiago | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Mountain_reflection_in_a_lake_%28Unsplash%29.jpg) |
| `vase` | Vase of Flowers, 1905 | Odilon Redon | [Cleveland Museum of Art](https://clevelandart.org/art/1935.233) |
| `sky-lake` | Clouds in a mountain lake | Ales Krivec | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Clouds_mirrored_in_a_mountain_lake_%28Unsplash%29.jpg) |
| `vale-of-kashmir` | Vale of Kashmir, 1867 | Robert S. Duncanson | [Cleveland Museum of Art](https://clevelandart.org/art/2014.12) |
| `antibes` | Gardener's House at Antibes, 1888 | Claude Monet | [Cleveland Museum of Art](https://clevelandart.org/art/1916.1044) |

## Adding one

1. Check that it's CC0 or in the public domain, and that no one in it can be recognised.
2. Crop it to 1080×1920 and save it as `src/assets/pictures/<id>.webp`, under about 250 KB.
   Posts use the middle 1080×1350. Save a 450×800 copy as `<id>.small.webp`,
   and a 216×384 one as `<id>.thumb.webp`, under about 20 KB.
3. Add it to `src/lib/picture/pictures.ts` and to the table above. `shade` is how much
   black, from 0 to 1, makes white words readable over its brightest part (4.5 to 1).
   `glow` is five of its colours, as OKLCH chroma and hue, with the chroma kept between 0.016
   and 0.062.

The fonts on them are open too (SIL Open Font License), from Fontsource.
