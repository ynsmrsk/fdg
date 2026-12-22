import { defineCollection, z } from 'astro:content';
import { file } from 'astro/loaders';

const text = z.object({ tr: z.string(), en: z.string(), ar: z.string() });

export const collections = {
  ilanlar: defineCollection({
    loader: file('src/data/ilanlar.json'),
    schema: ({ image }) => z.object({
      kaynak: z.object({ site: z.string(), no: z.string() }),
      durum: z.enum(['satilik', 'kiralik']),
      kapandi: z.boolean().optional(), // satıldı ya da kiralandı: ilan yayında kalır, rozetle gösterilir
      tur: z.enum(['Daire', 'Villa', 'Arsa', 'İşyeri']),
      fiyat: z.number(),
      eskiFiyat: z.number().optional(),
      il: z.string(), ilce: z.string(), mahalle: z.string(),
      tarih: z.string(),
      baslik: text,
      ozellikler: z.object({ tr: z.record(z.string(), z.string()), en: z.record(z.string(), z.string()), ar: z.record(z.string(), z.string()) }).optional(),
      foto: z.array(image())
    }).passthrough()
  })
};
