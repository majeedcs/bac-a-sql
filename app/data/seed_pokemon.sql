CREATE TABLE trainers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    hometown TEXT NOT NULL,
    badges INTEGER NOT NULL
);

CREATE TABLE pokemon (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pokedex_num INTEGER NOT NULL,
    name TEXT NOT NULL,
    type_primary TEXT NOT NULL,
    type_secondary TEXT,
    hp INTEGER NOT NULL,
    attack INTEGER NOT NULL,
    trainer_id INTEGER,
    FOREIGN KEY (trainer_id) REFERENCES trainers(id)
);

INSERT INTO trainers (name, hometown, badges) VALUES
    ('Ash Ketchum', 'Pallet Town', 8),
    ('Misty', 'Cerulean City', 4),
    ('Brock', 'Pewter City', 3),
    ('Cynthia', 'Celestic Town', 8);

INSERT INTO pokemon (pokedex_num, name, type_primary, type_secondary, hp, attack, trainer_id) VALUES
    (25, 'Pikachu', 'Electric', NULL, 35, 55, 1),
    (6, 'Charizard', 'Fire', 'Flying', 78, 84, 1),
    (121, 'Starmie', 'Water', 'Psychic', 60, 75, 2),
    (95, 'Onix', 'Rock', 'Ground', 35, 45, 3),
    (445, 'Garchomp', 'Dragon', 'Ground', 108, 130, 4),
    (143, 'Snorlax', 'Normal', NULL, 160, 110, NULL);