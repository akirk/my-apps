<?php
/**
 * App-provided launcher widgets.
 *
 * @package My_Apps
 */

namespace My_Apps;

defined( 'ABSPATH' ) || exit;

/** Discover and render widgets for the signed-in user. */
class Launcher_Widgets {
	const OPTION = 'my_apps_widgets';
	const UPCOMING = 'my-apps-upcoming';

	/**
	 * Collect definitions without loading any widget content.
	 *
	 * @param array $apps Current user's launcher apps.
	 */
	public static function available( $apps ) {
		if ( ! is_user_logged_in() ) {
			return array();
		}

		/**
		 * Register widgets by unique ID. Callbacks return data for the current user.
		 *
		 * @param array $widgets Definitions with app, name, layout and callback.
		 */
		$widgets = apply_filters( 'my_apps_widgets', array() );
		$available = array();
		$available[ self::UPCOMING ] = array(
			'app'             => '',
			'icon_background' => 'linear-gradient(135deg, #818cf8, #4338ca)',
			'name'            => __( 'Upcoming', 'my-apps' ),
			'layout'          => 'list',
			'callback'        => static function () use ( $apps ) {
				return self::upcoming( $apps );
			},
		);
		foreach ( (array) $widgets as $id => $widget ) {
			if ( self::UPCOMING === $id || ! is_string( $id ) || '' === $id || sanitize_key( $id ) !== $id
				|| ! is_array( $widget ) || ! isset( $widget['app'], $widget['name'], $widget['layout'], $widget['callback'] )
				|| ! is_string( $widget['app'] ) || ! isset( $apps[ $widget['app'] ] ) || ! empty( $apps[ $widget['app'] ]['hide'] )
				|| ! is_string( $widget['name'] ) || '' === trim( $widget['name'] )
				|| ! in_array( $widget['layout'], array( 'feature', 'list', 'conversation' ), true )
				|| ! is_callable( $widget['callback'] ) ) {
				continue;
			}
			$app = $apps[ $widget['app'] ];
			$widget['icon_background'] = $app['gradient'] ?? $app['icon_background'] ?? $widget['icon_background'] ?? '';
			$available[ $id ] = $widget;
		}
		return $available;
	}

	/**
	 * Merge the nearest events from visible apps in the site's time zone.
	 *
	 * @param array $apps Current user's launcher apps.
	 */
	private static function upcoming( $apps ) {
		$now = current_datetime();
		$today = $now->format( 'Y-m-d' );
		$items = array();
		foreach ( $apps as $slug => $app ) {
			if ( ! empty( $app['hide'] ) || ! has_filter( "my_apps_upcoming_{$slug}" ) ) {
				continue;
			}
			try {
				/**
				 * Supply events the current user can read for this app.
				 *
				 * @param array              $events Entries with title, url and when (Unix timestamp or Y-m-d).
				 * @param \DateTimeImmutable $now    Current site time.
				 */
				$events = apply_filters( "my_apps_upcoming_{$slug}", array(), $now );
			} catch ( \Throwable $error ) {
				continue;
			}
			foreach ( (array) $events as $event ) {
				if ( ! is_array( $event ) || ! is_string( $event['title'] ?? null ) || '' === trim( $event['title'] )
					|| ! is_string( $event['url'] ?? null ) || ! esc_url( $event['url'] ) ) {
					continue;
				}
				$when = $event['when'] ?? null;
				if ( is_int( $when ) && $when >= $now->getTimestamp() ) {
					$date = $now->setTimestamp( $when );
				} elseif ( is_string( $when ) && preg_match( '/^\d{4}-\d{2}-\d{2}$/D', $when ) && $when >= $today ) {
					$date = \DateTimeImmutable::createFromFormat( '!Y-m-d', $when, $now->getTimezone() );
					if ( ! $date || $date->format( 'Y-m-d' ) !== $when ) {
						continue;
					}
				} else {
					continue;
				}
				$label = $date->format( 'Y-m-d' ) === $today ? __( 'Today', 'my-apps' ) : wp_date( 'M j', $date->getTimestamp() );
				if ( is_int( $when ) ) {
					$label .= ' · ' . wp_date( get_option( 'time_format' ), $when );
				}
				$items[] = array(
					'title' => $event['title'],
					'url'   => $event['url'],
					'sort'  => $date->getTimestamp(),
					'meta'  => $label . ' · ' . $app['name'],
				);
			}
		}
		return array(
			'items' => wp_list_sort( $items, 'sort', 'ASC' ),
			'empty' => __( 'Nothing coming up.', 'my-apps' ),
		);
	}

	/**
	 * Render the picker and its selected cards, including after an app is restored.
	 *
	 * @param array $apps Current user's launcher apps.
	 */
	public static function render_area( $apps ) {
		$widgets = self::available( $apps );
		if ( $widgets ) {
			$selected_widgets = self::selected();
			$ordered_widgets = array_intersect_key( array_flip( $selected_widgets ), $widgets );
			$ordered_widgets = array_replace( $ordered_widgets, $widgets );
			include __DIR__ . '/templates/widgets.php';
		}
	}

	public static function selected() {
		$ids = get_user_option( self::OPTION );
		return is_array( $ids ) ? $ids : array();
	}

	/** Register metadata-only abilities for launcher widget preferences. */
	public static function register_abilities() {
		$common = array(
			'category'            => 'my-apps',
			'permission_callback' => 'is_user_logged_in',
			'output_schema'       => array(
				'type'       => 'object',
				'properties' => array(
					'widgets' => array(
						'type'  => 'array',
						'items' => array(
							'type'       => 'object',
							'properties' => array(
								'id'         => array( 'type' => 'string' ),
								'name'       => array( 'type' => 'string' ),
								'app'        => array( 'type' => 'string' ),
								'enabled'    => array( 'type' => 'boolean' ),
								'position'   => array( 'type' => 'integer' ),
								'color'      => array( 'type' => 'string' ),
								'background' => array( 'type' => 'string' ),
							),
						),
					),
				),
			),
			'meta'                => array(
				'show_in_rest' => true,
				'annotations'  => array(
					'readonly'    => true,
					'destructive' => false,
					'idempotent'  => true,
				),
			),
		);
		wp_register_ability(
			'my-apps/get-widgets',
			$common + array(
				'label'            => __( 'List My Apps widgets', 'my-apps' ),
				'description'      => __( 'List available launcher widgets, their IDs, enabled state, one-based positions (zero for disabled), custom colors and app backgrounds. Widget contents are excluded.', 'my-apps' ),
				'execute_callback' => array( self::class, 'preferences' ),
			)
		);
		$common['meta']['annotations']['readonly'] = false;
		wp_register_ability(
			'my-apps/set-widget',
			$common + array(
				'label'            => __( 'Customize a My Apps widget', 'my-apps' ),
				'description'      => __( 'Show, hide, move or recolor one launcher widget by ID from my-apps/get-widgets. Position starts at 1. Use #RRGGBB for color or an empty string to restore the app background. Omitted settings are preserved.', 'my-apps' ),
				'input_schema'     => array(
					'type'                 => 'object',
					'required'             => array( 'id' ),
					'additionalProperties' => false,
					'properties'           => array(
						'id'       => array( 'type' => 'string' ),
						'enabled'  => array( 'type' => 'boolean' ),
						'position' => array(
							'type'    => 'integer',
							'minimum' => 1,
						),
						'color'    => array(
							'type'    => 'string',
							'pattern' => '^(#[a-fA-F0-9]{6})?$',
						),
					),
				),
				'execute_callback' => array( self::class, 'set_widget' ),
			)
		);
	}

	/** Return settings without calling providers or disclosing private card contents. */
	public static function preferences() {
		$widgets = self::available( My_Apps::get_apps() );
		$positions = array_flip( array_values( array_intersect( self::selected(), array_keys( $widgets ) ) ) );
		$rows = array();
		foreach ( $widgets as $id => $widget ) {
			$rows[] = array(
				'id'         => $id,
				'name'       => $widget['name'],
				'app'        => $widget['app'],
				'enabled'    => isset( $positions[ $id ] ),
				'position'   => isset( $positions[ $id ] ) ? $positions[ $id ] + 1 : 0,
				'color'      => (string) get_user_option( 'my_apps_widget_color_' . $id ),
				'background' => $widget['icon_background'],
			);
		}
		return array( 'widgets' => $rows );
	}

	/**
	 * Update a single widget and return the resulting settings.
	 *
	 * @param array $input Widget preferences.
	 */
	public static function set_widget( $input ) {
		$result = self::update_widget( $input, self::available( My_Apps::get_apps() ) );
		return is_wp_error( $result ) ? $result : self::preferences();
	}

	/**
	 * Share validation and storage between the launcher and the Abilities API.
	 *
	 * @param array $input Widget preferences.
	 * @param array $widgets Available definitions.
	 */
	private static function update_widget( $input, $widgets ) {
		$id = $input['id'];
		if ( ! isset( $widgets[ $id ] ) || count( $input ) < 2 ) {
			return new \WP_Error( 'invalid_widget', __( 'Choose an available widget and a setting to change.', 'my-apps' ) );
		}
		if ( array_key_exists( 'color', $input ) && ( ! is_string( $input['color'] ) || ! preg_match( '/^(#[a-fA-F0-9]{6})?$/D', $input['color'] ) ) ) {
			return new \WP_Error( 'invalid_color', __( 'Invalid widget color.', 'my-apps' ) );
		}
		$ids = self::selected();
		$updated = $ids;
		$enabled = in_array( $id, $ids, true );
		if ( isset( $input['enabled'] ) && $enabled !== $input['enabled'] ) {
			if ( ! $input['enabled'] ) {
				$updated = array_values( array_diff( $ids, array( $id ) ) );
			} elseif ( self::UPCOMING === $id ) {
				array_unshift( $updated, $id );
			} else {
				$updated[] = $id;
			}
		}
		if ( isset( $input['position'] ) ) {
			$visible = array_intersect( $updated, array_keys( $widgets ) );
			if ( ! in_array( $id, $visible, true ) || $input['position'] < 1 || $input['position'] > count( $visible ) ) {
				return new \WP_Error( 'invalid_position', __( 'Choose a position within the enabled widgets.', 'my-apps' ) );
			}
			$order = array_values( array_diff( $visible, array( $id ) ) );
			array_splice( $order, $input['position'] - 1, 0, array( $id ) );
			$updated = array_replace( $updated, array_combine( array_keys( $visible ), $order ) );
		}
		if ( $updated !== $ids && ! update_user_option( get_current_user_id(), self::OPTION, $updated ) ) {
			return new \WP_Error( 'widget_save_failed', __( 'Could not save your widget choice.', 'my-apps' ) );
		}
		if ( isset( $input['color'] ) ) {
			$key = 'my_apps_widget_color_' . $id;
			if ( '' === $input['color'] ) {
				delete_user_option( get_current_user_id(), $key );
			} else {
				update_user_option( get_current_user_id(), $key, $input['color'] );
			}
			if ( (string) get_user_option( $key ) !== $input['color'] ) {
				return new \WP_Error( 'widget_color_failed', __( 'Could not save your widget color.', 'my-apps' ) );
			}
		}
		return true;
	}

	/** Save the current user's color choice. */
	public static function ajax_color() {
		check_ajax_referer( 'my_apps_launcher', 'nonce' );
		$input = array(
			'id'    => isset( $_POST['widget'] ) ? sanitize_key( wp_unslash( $_POST['widget'] ) ) : '',
			'color' => isset( $_POST['color'] ) && is_string( $_POST['color'] ) ? sanitize_hex_color( wp_unslash( $_POST['color'] ) ) : null,
		);
		if ( is_wp_error( self::update_widget( $input, self::available( My_Apps::get_apps() ) ) ) ) {
			wp_send_json_error();
		}
		wp_send_json_success();
	}

	/** Reorder the cards on screen, leaving hidden and empty widgets in their slots. */
	public static function ajax_order() {
		check_ajax_referer( 'my_apps_launcher', 'nonce' );
		$order = isset( $_POST['order'] ) && is_array( $_POST['order'] )
			? array_map( 'sanitize_key', wp_unslash( $_POST['order'] ) )
			: array();
		$ids = self::selected();
		$moving = array_intersect( $ids, $order );
		if ( ! $order || count( $moving ) !== count( $order ) || count( array_unique( $order ) ) !== count( $order ) ) {
			wp_send_json_error();
		}

		$updated = array_replace( $ids, array_combine( array_keys( $moving ), $order ) );
		if ( $updated !== $ids && ! update_user_option( get_current_user_id(), self::OPTION, $updated ) ) {
			wp_send_json_error();
		}
		wp_send_json_success();
	}

	/** Update just one choice, preserving preferences for hidden or inactive apps. */
	public static function ajax_toggle() {
		check_ajax_referer( 'my_apps_launcher', 'nonce' );
		$id = isset( $_POST['widget'] ) && is_string( $_POST['widget'] ) ? sanitize_key( wp_unslash( $_POST['widget'] ) ) : '';
		$enabled = isset( $_POST['enabled'] ) ? sanitize_key( wp_unslash( $_POST['enabled'] ) ) : '';
		$widgets = self::available( My_Apps::get_apps() );
		if ( ! isset( $widgets[ $id ] ) || ! in_array( $enabled, array( '0', '1' ), true ) ) {
			wp_send_json_error();
		}

		$input = array(
			'id'      => $id,
			'enabled' => '1' === $enabled,
		);
		if ( is_wp_error( self::update_widget( $input, $widgets ) ) ) {
			wp_send_json_error();
		}

		ob_start();
		if ( '1' === $enabled ) {
			self::render( $widgets[ $id ] );
		}
		wp_send_json_success( ob_get_clean() );
	}

	/**
	 * Render an enabled widget. An empty result has no footprint on the launcher.
	 *
	 * @param array $widget Validated definition.
	 */
	public static function render( $widget ) {
		// Only the returned fields belong in the card, even if an app prints markup.
		ob_start();
		try {
			$data = call_user_func( $widget['callback'] );
		} catch ( \Throwable $error ) {
			return;
		} finally {
			ob_end_clean();
		}
		if ( ! is_array( $data ) ) {
			return;
		}

		$items = array();
		foreach ( (array) ( $data['items'] ?? array() ) as $item ) {
			if ( is_array( $item ) && is_string( $item['title'] ?? null ) && '' !== trim( $item['title'] )
				&& is_string( $item['url'] ?? null ) && esc_url( $item['url'] ) ) {
				$items[] = $item;
			}
			if ( count( $items ) >= 3 ) {
				break;
			}
		}
		foreach ( array( 'title', 'url', 'image', 'text', 'question', 'answer', 'empty' ) as $field ) {
			$data[ $field ] = is_string( $data[ $field ] ?? null ) ? trim( $data[ $field ] ) : '';
		}
		if ( 'list' === $widget['layout'] ? ( ! $items && '' === $data['empty'] ) : ( '' === $data['title'] || ! esc_url( $data['url'] ) ) ) {
			return;
		}
		include __DIR__ . '/templates/widget.php';
	}
}
