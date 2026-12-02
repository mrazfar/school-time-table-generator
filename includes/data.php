<?php
if ( ! defined( 'ABSPATH' ) ) { exit; }

function jw_days() {
	return [ [ 'ISN', 'Isnin' ], [ 'SEL', 'Selasa' ], [ 'RAB', 'Rabu' ], [ 'KHA', 'Khamis' ], [ 'JUM', 'Jumaat' ] ];
}

/** Contoh permulaan: 10 waktu (30 minit) + REHAT. Boleh diubah sepenuhnya di editor. */
function jw_default_data() {
	$times = [ '07:30 - 08:00', '08:00 - 08:30', '08:30 - 09:00', '09:00 - 09:30', '09:30 - 10:00', 'REHAT', '10:30 - 11:00', '11:00 - 11:30', '11:30 - 12:00', '12:00 - 12:30', '12:30 - 13:00' ];
	$cols  = [];
	$n     = 0;
	foreach ( $times as $t ) {
		if ( 'REHAT' === $t ) { $cols[] = [ 'l' => 'REHAT', 't' => '10:00 - 10:30', 'b' => 1 ]; continue; }
		$n++;
		$cols[] = [ 'l' => (string) $n, 't' => $t, 'b' => 0 ];
	}
	return [ 'cols' => $cols, 'cells' => [ [], [], [], [], [] ] ];
}

/**
 * Bersihkan & sahkan data jadual (daripada JSON editor). Struktur:
 * cols: [{l: label, t: masa, b: 1 jika REHAT}]
 * cells[hari 0-4]: [{c: lajur mula, w: bilangan lajur, s: subjek, x: nota, g: guru, m: masa khas, k: warna}]
 */
function jw_clean_data( $d ) {
	if ( ! is_array( $d ) || empty( $d['cols'] ) || ! is_array( $d['cols'] ) ) { return jw_default_data(); }
	$cols = [];
	foreach ( array_slice( $d['cols'], 0, 24 ) as $c ) {
		if ( ! is_array( $c ) ) { continue; }
		$cols[] = [
			'l' => mb_substr( sanitize_text_field( isset( $c['l'] ) ? $c['l'] : '' ), 0, 30 ),
			't' => mb_substr( sanitize_text_field( isset( $c['t'] ) ? $c['t'] : '' ), 0, 30 ),
			'b' => empty( $c['b'] ) ? 0 : 1,
		];
	}
	if ( ! $cols ) { return jw_default_data(); }
	$n     = count( $cols );
	$cells = [];
	for ( $di = 0; $di < 5; $di++ ) {
		$row  = [];
		$used = array_fill( 0, $n, false );
		$list = ( isset( $d['cells'][ $di ] ) && is_array( $d['cells'][ $di ] ) ) ? array_values( array_filter( $d['cells'][ $di ], 'is_array' ) ) : [];
		usort( $list, function ( $a, $b ) { return ( (int) ( isset( $a['c'] ) ? $a['c'] : 0 ) ) <=> ( (int) ( isset( $b['c'] ) ? $b['c'] : 0 ) ); } );
		foreach ( $list as $ce ) {
			$c = isset( $ce['c'] ) ? (int) $ce['c'] : -1;
			if ( $c < 0 || $c >= $n || $cols[ $c ]['b'] || $used[ $c ] ) { continue; }
			$want = max( 1, isset( $ce['w'] ) ? (int) $ce['w'] : 1 );
			$span = 0;
			for ( $i = $c; $i < $n && $span < $want; $i++ ) {
				if ( $cols[ $i ]['b'] || $used[ $i ] ) { break; }
				$span++;
			}
			$item = [
				'c' => $c, 'w' => $span,
				's' => mb_substr( sanitize_text_field( isset( $ce['s'] ) ? $ce['s'] : '' ), 0, 60 ),
				'x' => mb_substr( sanitize_text_field( isset( $ce['x'] ) ? $ce['x'] : '' ), 0, 40 ),
				'g' => mb_substr( sanitize_text_field( isset( $ce['g'] ) ? $ce['g'] : '' ), 0, 80 ),
				'm' => mb_substr( sanitize_text_field( isset( $ce['m'] ) ? $ce['m'] : '' ), 0, 30 ),
				'k' => (string) sanitize_hex_color( isset( $ce['k'] ) ? $ce['k'] : '' ),
			];
			if ( '' === $item['s'] . $item['x'] . $item['g'] . $item['m'] ) { continue; }
			for ( $i = $c; $i < $c + $span; $i++ ) { $used[ $i ] = true; }
			$row[] = $item;
		}
		$cells[ $di ] = $row;
	}
	return [ 'cols' => $cols, 'cells' => $cells ];
}

function jw_get_data( $id ) {
	$raw = get_post_meta( $id, '_jw_data', true );
	$arr = $raw ? json_decode( $raw, true ) : null;
	return jw_clean_data( $arr );
}

/** Warna teks (gelap/cerah) mengikut latar. */
function jw_text_color( $hex ) {
	$hex = ltrim( (string) $hex, '#' );
	if ( 3 === strlen( $hex ) ) { $hex = preg_replace( '/(.)/', '$1$1', $hex ); }
	if ( 6 !== strlen( $hex ) ) { return '#1b2438'; }
	list( $r, $g, $b ) = array_map( 'hexdec', str_split( $hex, 2 ) );
	return ( ( 0.299 * $r + 0.587 * $g + 0.114 * $b ) > 150 ) ? '#1b2438' : '#ffffff';
}
