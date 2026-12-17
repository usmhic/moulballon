-- +goose Up
-- Launch geography. Tangier is live first; other cities are activated as the
-- platform expands (UPDATE cities SET active = true WHERE id = '...').
INSERT INTO regions (id, name) VALUES
    ('tanger-tetouan-al-hoceima', 'Tanger-Tétouan-Al Hoceïma'),
    ('rabat-sale-kenitra', 'Rabat-Salé-Kénitra'),
    ('casablanca-settat', 'Casablanca-Settat'),
    ('fes-meknes', 'Fès-Meknès'),
    ('marrakech-safi', 'Marrakech-Safi'),
    ('oriental', 'Oriental'),
    ('souss-massa', 'Souss-Massa');

INSERT INTO cities (id, region_id, name, name_fr, name_ar, lat, lng, active, sort) VALUES
    ('tangier',       'tanger-tetouan-al-hoceima', 'Tangier',       'Tanger',        'طنجة',         35.7595, -5.8340, true,  1),
    ('tetouan',       'tanger-tetouan-al-hoceima', 'Tetouan',       'Tétouan',       'تطوان',        35.5785, -5.3684, false, 2),
    ('mdiq',          'tanger-tetouan-al-hoceima', 'M''diq',        'M''diq',        'المضيق',       35.6859, -5.3254, false, 3),
    ('fnideq',        'tanger-tetouan-al-hoceima', 'Fnideq',        'Fnideq',        'الفنيدق',      35.8487, -5.3573, false, 4),
    ('martil',        'tanger-tetouan-al-hoceima', 'Martil',        'Martil',        'مرتيل',        35.6167, -5.2750, false, 5),
    ('asilah',        'tanger-tetouan-al-hoceima', 'Asilah',        'Asilah',        'أصيلة',        35.4651, -6.0346, false, 6),
    ('larache',       'tanger-tetouan-al-hoceima', 'Larache',       'Larache',       'العرائش',      35.1932, -6.1557, false, 7),
    ('ksar-el-kebir', 'tanger-tetouan-al-hoceima', 'Ksar El Kebir', 'Ksar El Kébir', 'القصر الكبير', 35.0017, -5.9077, false, 8),
    ('chefchaouen',   'tanger-tetouan-al-hoceima', 'Chefchaouen',   'Chefchaouen',   'شفشاون',       35.1688, -5.2636, false, 9),
    ('ouazzane',      'tanger-tetouan-al-hoceima', 'Ouazzane',      'Ouezzane',      'وزان',         34.7972, -5.5785, false, 10),
    ('al-hoceima',    'tanger-tetouan-al-hoceima', 'Al Hoceima',    'Al Hoceïma',    'الحسيمة',      35.2517, -3.9372, false, 11),
    ('rabat',         'rabat-sale-kenitra',        'Rabat',         'Rabat',         'الرباط',       34.0209, -6.8416, false, 20),
    ('casablanca',    'casablanca-settat',         'Casablanca',    'Casablanca',    'الدار البيضاء', 33.5731, -7.5898, false, 21),
    ('fes',           'fes-meknes',                'Fez',           'Fès',           'فاس',          34.0181, -5.0078, false, 22),
    ('marrakech',     'marrakech-safi',            'Marrakech',     'Marrakech',     'مراكش',        31.6295, -7.9811, false, 23),
    ('oujda',         'oriental',                  'Oujda',         'Oujda',         'وجدة',         34.6814, -1.9086, false, 24),
    ('agadir',        'souss-massa',               'Agadir',        'Agadir',        'أكادير',       30.4278, -9.5981, false, 25);

-- +goose Down
DELETE FROM cities;
DELETE FROM regions;
