# Laporan Kontras WCAG 2.1

| Pasangan | Teks/Foreground | Latar/Background | Rasio | AA normal | AA besar/UI |
|---|---|---|---:|---|---|
| Ink / Paper | #171717 | #F5F3ED | 16.16:1 | Ya | Ya |
| Ink / Surface | #171717 | #FFFFFF | 17.93:1 | Ya | Ya |
| White / Blue button | #FFFFFF | #2563EB | 5.17:1 | Ya | Ya |
| Ink / Lime | #171717 | #E8FF45 | 16.07:1 | Ya | Ya |
| Lime active-nav border / Sidebar | #E8FF45 | #171717 | 16.07:1 | N/A | Ya |
| Blue control / Surface | #2563EB | #FFFFFF | 5.17:1 | N/A | Ya |
| Focus ring / Surface | #1D4ED8 | #FFFFFF | 6.70:1 | N/A | Ya |
| White / Red-text button | #FFFFFF | #A92F24 | 6.73:1 | Ya | Ya |
| Red candidate text / Paper | #D94B3D | #F5F3ED | 3.77:1 | Tidak | Ya |
| Red candidate text / Surface | #D94B3D | #FFFFFF | 4.18:1 | Tidak | Ya |
| Red text / Paper | #A92F24 | #F5F3ED | 6.07:1 | Ya | Ya |
| Red text / Alert danger | #A92F24 | #FFE5E1 | 5.63:1 | Ya | Ya |
| Pending text / Pending background | #4B3100 | #F7C948 | 7.71:1 | Ya | Ya |
| Amber badge border / Pending background | #A15C00 | #F7C948 | 3.31:1 | N/A | Ya |
| Revision text / Revision background | #5A2202 | #FFB15A | 7.02:1 | Ya | Ya |
| Revision badge border / Revision background | #5A2202 | #FFB15A | 7.02:1 | N/A | Ya |
| Rejected text / Rejected background | #7D1F18 | #F6A79F | 5.26:1 | Ya | Ya |
| Completed text / Completed background | #0B5534 | #86D6AD | 5.18:1 | Ya | Ya |
| Gray-dark / Draft background | #3F3F3F | #E4E4E4 | 8.28:1 | Ya | Ya |
| Gray-dark / Cancelled background | #3F3F3F | #D1D1D1 | 6.90:1 | Ya | Ya |
| Gray dark / Paper | #3F3F3F | #F5F3ED | 9.49:1 | Ya | Ya |
| White / Sidebar | #FFFFFF | #171717 | 17.93:1 | Ya | Ya |

Rasio dihitung lokal dengan rumus relative luminance WCAG 2.1.

## Keputusan

- `#D94B3D` tidak digunakan sebagai teks kecil; varian `red-text` adalah `#A92F24`.
- Lime hanya digunakan pada ink/lime atau permukaan gelap.
- Status memakai teks dan ikon, bukan hanya warna.