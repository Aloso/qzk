UPDATE events_migration
SET place = CASE
	WHEN json_extract(place, '$.room') IN (
		'Ganzes Zentrum',
		'*innen-Raum',
		'Gelber Raum',
		'Blauer Raum',
		'Rückzugsraum'
	) THEN json_set(
		json_set(
			place,
			'$.name',
			CASE json_extract(place, '$.name')
				WHEN 'Queeres Zentrum Kassel' THEN 'QZ_1'
				ELSE json_extract(place, '$.name')
			END
		),
		'$.room',
		CASE json_extract(place, '$.room')
			WHEN 'Ganzes Zentrum' THEN 'QZ_1.0'
			WHEN '*innen-Raum' THEN 'QZ_1.1'
			WHEN 'Gelber Raum' THEN 'QZ_1.2'
			WHEN 'Blauer Raum' THEN 'QZ_1.3'
			WHEN 'Rückzugsraum' THEN 'QZ_1.4'
		END
	)
	WHEN json_extract(place, '$.name') = 'Queeres Zentrum Kassel' THEN json_set(
		place,
		'$.name',
		'QZ_1'
	)
END
WHERE json_valid(place)
	AND json_extract(place, '$.name') IN ('Queeres Zentrum Kassel', 'QZ_1')
	AND (
		json_extract(place, '$.name') = 'Queeres Zentrum Kassel'
		OR json_extract(place, '$.room') IN (
			'Ganzes Zentrum',
			'*innen-Raum',
			'Gelber Raum',
			'Blauer Raum',
			'Rückzugsraum'
		)
	);