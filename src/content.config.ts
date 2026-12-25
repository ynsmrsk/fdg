import { defineCollection, z } from 'astro:content';
import { file } from 'astro/loaders';

const text = z.object({ tr: z.string(), en: z.string(), ar: z.string() });

export const collections = {
  ilanlar: defineCollection({
    loader: file('src/data/ilanlar.json'),
    schema: z.object({
      kaynak: z.object({ site: z.string(), no: z.string() }),
      sahibinden: z.string().regex(/^https:\/\/([a-z]+\.)?(sahibinden\.com|shbd\.io)\/\S+$/).optional(), // İlanın Sahibinden'de Paylaş'tan kopyalanan tam adresi; yazılınca "Sahibinden’de gör" düğmesi çıkar. Numaradan adres kurulmaz: sayfa bulunamıyor
      durum: z.enum(['satilik', 'kiralik']),
      kapandi: z.boolean().optional(), // satıldı ya da kiralandı: ilan yayında kalır, rozetle gösterilir
      tur: z.enum(['Daire', 'Villa', 'Arsa', 'İşyeri']),
      fiyat: z.number(),
      eskiFiyat: z.number().optional(),
      il: z.string(), ilce: z.string(), mahalle: z.string(),
      tarih: z.string().optional(), // Sahibinden dosyasında tarih yoktur; olmayan ilanda gösterilmez
      sira: z.number(), // büyük olan daha yenidir
      ornek: z.boolean().optional(), // fotoğrafları örnektir, gerçeği bekleniyor
      guncel: z.string().optional(), // ilanın sitede son değiştiği gün; site haritasında Google'a söylenir
      baslik: text,
      aciklama: z.object({ tr: z.array(z.string()), en: z.array(z.string()), ar: z.array(z.string()) }).optional(), // en çok beş kısa madde; tabloda olanı tekrarlamaz
      ozellikler: z.object({ tr: z.record(z.string(), z.string()), en: z.record(z.string(), z.string()), ar: z.record(z.string(), z.string()) }).optional(),
      foto: z.array(z.string().regex(/^[0-9a-f]{10}$/)).min(1) // public/foto'daki adlar (scripts/foto.mjs)
    }).passthrough()
  })
};
