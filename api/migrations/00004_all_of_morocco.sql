-- +goose Up
-- Moul Ballon covers the whole of Morocco: the twelve regions, the main cities
-- of each, and the largest cities open from the start. Regions gain a country
-- code so that other countries can be added later without a new table.

ALTER TABLE regions ADD COLUMN country_code char(2) NOT NULL DEFAULT 'MA'
    CHECK (country_code ~ '^[A-Z]{2}$');

INSERT INTO regions (id, name) VALUES
    ('beni-mellal-khenifra',          'Béni Mellal-Khénifra'),
    ('draa-tafilalet',                'Drâa-Tafilalet'),
    ('guelmim-oued-noun',             'Guelmim-Oued Noun'),
    ('laayoune-sakia-el-hamra',       'Laâyoune-Sakia El Hamra'),
    ('dakhla-oued-ed-dahab',          'Dakhla-Oued Ed-Dahab')
ON CONFLICT (id) DO NOTHING;

INSERT INTO cities (id, region_id, name, name_fr, name_ar, lat, lng, active, sort) VALUES
    ('sale',         'rabat-sale-kenitra',      'Salé',         'Salé',         'سلا',          34.0531, -6.7985, false, 30),
    ('kenitra',      'rabat-sale-kenitra',      'Kenitra',      'Kénitra',      'القنيطرة',      34.2610, -6.5802, false, 31),
    ('temara',       'rabat-sale-kenitra',      'Temara',       'Témara',       'تمارة',        33.9287, -6.9063, false, 32),
    ('mohammedia',   'casablanca-settat',       'Mohammedia',   'Mohammédia',   'المحمدية',      33.6866, -7.3830, false, 33),
    ('el-jadida',    'casablanca-settat',       'El Jadida',    'El Jadida',    'الجديدة',       33.2316, -8.5007, false, 34),
    ('settat',       'casablanca-settat',       'Settat',       'Settat',       'سطات',         33.0010, -7.6166, false, 35),
    ('meknes',       'fes-meknes',              'Meknes',       'Meknès',       'مكناس',        33.8935, -5.5473, false, 36),
    ('taza',         'fes-meknes',              'Taza',         'Taza',         'تازة',         34.2100, -4.0100, false, 37),
    ('ifrane',       'fes-meknes',              'Ifrane',       'Ifrane',       'إفران',        33.5228, -5.1100, false, 38),
    ('safi',         'marrakech-safi',          'Safi',         'Safi',         'آسفي',         32.2994, -9.2372, false, 39),
    ('essaouira',    'marrakech-safi',          'Essaouira',    'Essaouira',    'الصويرة',      31.5085, -9.7595, false, 40),
    ('nador',        'oriental',                'Nador',        'Nador',        'الناظور',      35.1681, -2.9335, false, 41),
    ('berkane',      'oriental',                'Berkane',      'Berkane',      'بركان',        34.9200, -2.3200, false, 42),
    ('inezgane',     'souss-massa',             'Inezgane',     'Inezgane',     'إنزكان',       30.3550, -9.5400, false, 43),
    ('taroudant',    'souss-massa',             'Taroudant',    'Taroudant',    'تارودانت',     30.4703, -8.8770, false, 44),
    ('beni-mellal',  'beni-mellal-khenifra',    'Beni Mellal',  'Béni Mellal',  'بني ملال',     32.3373, -6.3498, false, 45),
    ('khouribga',    'beni-mellal-khenifra',    'Khouribga',    'Khouribga',    'خريبكة',       32.8811, -6.9063, false, 46),
    ('khenifra',     'beni-mellal-khenifra',    'Khenifra',     'Khénifra',     'خنيفرة',       32.9394, -5.6675, false, 47),
    ('errachidia',   'draa-tafilalet',          'Errachidia',   'Errachidia',   'الرشيدية',     31.9314, -4.4247, false, 48),
    ('ouarzazate',   'draa-tafilalet',          'Ouarzazate',   'Ouarzazate',   'ورزازات',      30.9335, -6.9370, false, 49),
    ('guelmim',      'guelmim-oued-noun',       'Guelmim',      'Guelmim',      'كلميم',        28.9870, -10.0574, false, 50),
    ('laayoune',     'laayoune-sakia-el-hamra', 'Laayoune',     'Laâyoune',     'العيون',       27.1253, -13.1625, false, 51),
    ('dakhla',       'dakhla-oued-ed-dahab',    'Dakhla',       'Dakhla',       'الداخلة',      23.6848, -15.9580, false, 52)
ON CONFLICT (id) DO NOTHING;

-- The largest cities first, then the rest in alphabetical order (sort 100).
UPDATE cities SET sort = 100;
UPDATE cities SET sort = s.sort, active = true
FROM (VALUES
    ('casablanca', 1), ('rabat', 2), ('marrakech', 3), ('fes', 4), ('tangier', 5),
    ('agadir', 6), ('meknes', 7), ('oujda', 8), ('kenitra', 9), ('tetouan', 10),
    ('sale', 11), ('el-jadida', 12)
) AS s(id, sort)
WHERE cities.id = s.id;

-- +goose Down
UPDATE cities SET active = (id = 'tangier');
UPDATE cities SET sort = s.sort
FROM (VALUES
    ('tangier', 1), ('tetouan', 2), ('mdiq', 3), ('fnideq', 4), ('martil', 5),
    ('asilah', 6), ('larache', 7), ('ksar-el-kebir', 8), ('chefchaouen', 9),
    ('ouazzane', 10), ('al-hoceima', 11), ('rabat', 20), ('casablanca', 21),
    ('fes', 22), ('marrakech', 23), ('oujda', 24), ('agadir', 25)
) AS s(id, sort)
WHERE cities.id = s.id;
-- Cities with users, venues or games stay; the others added above go.
DELETE FROM cities c
WHERE c.id IN ('sale', 'kenitra', 'temara', 'mohammedia', 'el-jadida', 'settat', 'meknes',
               'taza', 'ifrane', 'safi', 'essaouira', 'nador', 'berkane', 'inezgane',
               'taroudant', 'beni-mellal', 'khouribga', 'khenifra', 'errachidia',
               'ouarzazate', 'guelmim', 'laayoune', 'dakhla')
  AND NOT EXISTS (SELECT 1 FROM users u WHERE u.city_id = c.id)
  AND NOT EXISTS (SELECT 1 FROM venues v WHERE v.city_id = c.id)
  AND NOT EXISTS (SELECT 1 FROM games g WHERE g.city_id = c.id)
  AND NOT EXISTS (SELECT 1 FROM groups gr WHERE gr.city_id = c.id)
  AND NOT EXISTS (SELECT 1 FROM group_schedules s WHERE s.city_id = c.id);
DELETE FROM regions r
WHERE r.id IN ('beni-mellal-khenifra', 'draa-tafilalet', 'guelmim-oued-noun',
               'laayoune-sakia-el-hamra', 'dakhla-oued-ed-dahab')
  AND NOT EXISTS (SELECT 1 FROM cities c WHERE c.region_id = r.id);
ALTER TABLE regions DROP COLUMN country_code;
