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
	const COPIES = 'my_apps_widget_copies';
	const UPCOMING = 'my-apps-upcoming';
	const YEARS_AGO = 'my-apps-years-ago-today';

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
		$copies = self::copies();
		$available = array();
		$available[ self::UPCOMING ] = array(
			'app'             => '',
			'id'              => self::UPCOMING,
			'icon'            => array( 'icon_url' => My_Apps::icon_data_uri() ),
			'icon_background' => 'linear-gradient(135deg, #818cf8, #4338ca)',
			'name'            => __( 'Upcoming', 'my-apps' ),
			'layout'          => 'list',
			'callback'        => static function () use ( $apps ) {
				return self::upcoming( $apps );
			},
		);
		$available[ self::YEARS_AGO ] = array(
			'app'             => '',
			'id'              => self::YEARS_AGO,
			'icon'            => array( 'icon_url' => My_Apps::icon_data_uri() ),
			'icon_background' => 'linear-gradient(135deg, #fb923c, #c2410c)',
			'name'            => __( 'Years ago today', 'my-apps' ),
			'layout'          => 'list',
			'callback'        => static function () use ( $apps ) {
				return self::years_ago_today( $apps );
			},
		);
		foreach ( (array) $widgets as $id => $widget ) {
			if ( in_array( $id, array( self::UPCOMING, self::YEARS_AGO ), true ) || ! is_string( $id ) || '' === $id || sanitize_key( $id ) !== $id
				|| ! is_array( $widget ) || ! isset( $widget['app'], $widget['name'], $widget['layout'], $widget['callback'] )
				|| ! is_string( $widget['app'] ) || ! isset( $apps[ $widget['app'] ] ) || ! empty( $apps[ $widget['app'] ]['hide'] )
				|| ! is_string( $widget['name'] ) || '' === trim( $widget['name'] )
				|| ! in_array( $widget['layout'], array( 'feature', 'list', 'conversation' ), true )
				|| ! is_callable( $widget['callback'] ) ) {
				continue;
			}
			$app = $apps[ $widget['app'] ];
			$widget['icon_background'] = $app['gradient'] ?? $app['icon_background'] ?? $widget['icon_background'] ?? '';
			$widget['id'] = $id;
			$widget['type'] = $id;
			$widget['icon'] = $app;
			$widget['settings'] = self::setting_fields( $widget['settings'] ?? array() );
			$widget['actions'] = self::actions( $widget['actions'] ?? array() );
			$available[ $id ] = $widget;
			foreach ( $copies[ $id ] ?? array() as $copy_id => $number ) {
				if ( ! isset( $widgets[ $copy_id ] ) ) {
					$available[ $copy_id ] = self::copy_definition( $widget, $copy_id, $number );
				}
			}
		}
		return $available;
	}

	/** Keep only IDs and display numbers. Apps supply the current definitions on every request. */
	private static function copies() {
		$copies = get_user_option( self::COPIES );
		return is_array( $copies ) ? $copies : array();
	}

	/**
	 * Give the copy its own preference keys without duplicating provider registrations.
	 *
	 * @param array  $widget Original widget.
	 * @param string $id     Instance ID.
	 * @param int    $number Display number.
	 */
	private static function copy_definition( $widget, $id, $number ) {
		$widget['id'] = $id;
		/* translators: 1: Widget name, 2: Copy number. */
		$widget['name'] = sprintf( __( '%1$s (%2$d)', 'my-apps' ), $widget['name'], $number );
		return $widget;
	}

	/** Create another instance of an enabled app widget. */
	public static function ajax_copy() {
		check_ajax_referer( 'my_apps_launcher', 'nonce' );
		$id = isset( $_POST['widget'] ) ? sanitize_key( wp_unslash( $_POST['widget'] ) ) : '';
		$operation = isset( $_POST['operation'] ) ? sanitize_key( wp_unslash( $_POST['operation'] ) ) : '';
		$widgets = self::available( My_Apps::get_apps() );
		$selected = self::selected();
		$index = array_search( $id, $selected, true );
		if ( false === $index || empty( $widgets[ $id ]['app'] ) ) {
			wp_send_json_error();
		}

		$user = get_current_user_id();
		$type = $widgets[ $id ]['type'];
		$copies = self::copies();
		if ( 'add' !== $operation ) {
			wp_send_json_error();
		}

		$copy_id = 'copy-' . wp_generate_uuid4();
		$number = empty( $copies[ $type ] ) ? 2 : max( $copies[ $type ] ) + 1;
		$copy = self::copy_definition( $widgets[ $type ], $copy_id, $number );
		$input = array(
			'id'        => $copy_id,
			'settings'  => self::settings( $widgets[ $id ] ),
			'color'     => (string) get_user_option( 'my_apps_widget_color_' . $id ),
			'show_icon' => ! get_user_option( 'my_apps_widget_hide_icon_' . $id ),
		);
		if ( is_wp_error( self::update_widget( $input, array( $copy_id => $copy ) ) ) ) {
			self::clear_preferences( $copy_id );
			wp_send_json_error();
		}
		ob_start();
		self::render( $copy );
		$html = ob_get_clean();
		$copies[ $type ][ $copy_id ] = $number;
		array_splice( $selected, $index + 1, 0, array( $copy_id ) );
		if ( '' === $html || ! update_user_option( $user, self::COPIES, $copies ) ) {
			self::clear_preferences( $copy_id );
			wp_send_json_error();
		}
		if ( ! update_user_option( $user, self::OPTION, $selected ) ) {
			unset( $copies[ $type ][ $copy_id ] );
			update_user_option( $user, self::COPIES, $copies );
			self::clear_preferences( $copy_id );
			wp_send_json_error();
		}
		wp_send_json_success(
			array(
				'id'    => $copy_id,
				'color' => $input['color'],
				'html'  => $html,
			)
		);
	}

	/**
	 * Clean up settings when a copy is discarded.
	 *
	 * @param string $id Copy ID.
	 */
	private static function clear_preferences( $id ) {
		foreach ( array( 'settings', 'color', 'hide_icon' ) as $key ) {
			delete_user_option( get_current_user_id(), 'my_apps_widget_' . $key . '_' . $id );
		}
	}

	/**
	 * Normalize app-defined select fields against the user's saved choices.
	 *
	 * @param array $fields Field definitions.
	 */
	private static function setting_fields( $fields ) {
		$valid = array();
		foreach ( (array) $fields as $key => $field ) {
			if ( ! is_string( $key ) || ! $key || sanitize_key( $key ) !== $key || ! is_array( $field )
				|| ! is_string( $field['label'] ?? null ) || ! is_array( $field['options'] ?? null ) ) {
				continue;
			}
			$options = array_filter( $field['options'], 'is_string' );
			if ( ! $options ) {
				continue;
			}
			$default = $field['default'] ?? null;
			$valid[ $key ] = array(
				'label'   => $field['label'],
				'options' => $options,
				'default' => is_string( $default ) && isset( $options[ $default ] ) ? $default : (string) key( $options ),
			);
		}
		return $valid;
	}

	/**
	 * Only expose actions with a single, registered target.
	 *
	 * @param array $actions App-declared actions.
	 */
	private static function actions( $actions ) {
		$valid = array();
		foreach ( (array) $actions as $key => $action ) {
			if ( ! is_string( $key ) || ! $key || sanitize_key( $key ) !== $key || ! is_array( $action )
				|| ! is_string( $action['label'] ?? null ) || '' === trim( $action['label'] )
				|| 1 !== count( array_intersect( array_keys( $action ), array( 'url', 'callback', 'ability' ) ) ) ) {
				continue;
			}
			if ( is_callable( $action['callback'] ?? null )
				|| ( is_string( $action['url'] ?? null ) && esc_url( $action['url'] ) )
				|| ( is_string( $action['ability'] ?? null ) && function_exists( 'wp_has_ability' ) && wp_has_ability( $action['ability'] ) ) ) {
				if ( ! is_string( $action['icon'] ?? null ) || ! preg_match( '/^dashicons-[a-z0-9-]+$/D', $action['icon'] ) ) {
					$action['icon'] = isset( $action['url'] ) ? 'dashicons-external' : 'dashicons-update';
				}
				$valid[ $key ] = $action;
			}
		}
		return $valid;
	}

	/**
	 * Ignore stale choices when an app removes a field or option.
	 *
	 * @param array $widget Widget definition.
	 */
	private static function settings( $widget ) {
		if ( empty( $widget['settings'] ) ) {
			return array();
		}
		$saved = get_user_option( 'my_apps_widget_settings_' . $widget['id'] );
		$values = array();
		foreach ( $widget['settings'] as $name => $field ) {
			$value = $saved[ $name ] ?? null;
			$values[ $name ] = is_string( $value ) && isset( $field['options'][ $value ] ) ? $value : $field['default'];
		}
		return $values;
	}

	/** Update a setting or run a registered action on one visible, enabled card. */
	public static function ajax_interact() {
		check_ajax_referer( 'my_apps_launcher', 'nonce' );
		$id = isset( $_POST['widget'] ) ? sanitize_key( wp_unslash( $_POST['widget'] ) ) : '';
		$widgets = self::available( My_Apps::get_apps() );
		if ( ! isset( $widgets[ $id ] ) || ! in_array( $id, self::selected(), true ) ) {
			wp_send_json_error();
		}
		$widget = $widgets[ $id ];
		$current = '';
		if ( isset( $_POST['show_icon'] ) ) {
			$show = sanitize_key( wp_unslash( $_POST['show_icon'] ) );
			if ( ! in_array( $show, array( '0', '1' ), true ) || is_wp_error(
				self::update_widget(
					array(
						'id'        => $id,
						'show_icon' => '1' === $show,
					),
					$widgets
				)
			) ) {
				wp_send_json_error();
			}
			wp_send_json_success();
		}
		if ( isset( $_POST['setting'], $_POST['value'] ) ) {
			$name = sanitize_key( wp_unslash( $_POST['setting'] ) );
			$value = sanitize_text_field( wp_unslash( $_POST['value'] ) );
			$result = self::update_widget(
				array(
					'id'       => $id,
					'settings' => array( $name => $value ),
				),
				$widgets
			);
			if ( is_wp_error( $result ) ) {
				wp_send_json_error();
			}
		} else {
			$key = isset( $_POST['operation'] ) ? sanitize_key( wp_unslash( $_POST['operation'] ) ) : '';
			$action = $widget['actions'][ $key ] ?? null;
			if ( ! $action || isset( $action['url'] ) ) {
				wp_send_json_error();
			}
			if ( isset( $action['ability'] ) ) {
				if ( ! function_exists( 'wp_get_ability' ) ) {
					wp_send_json_error();
				}
				$ability = wp_get_ability( $action['ability'] );
				if ( ! $ability ) {
					wp_send_json_error();
				}
				$result = $ability->execute( $action['input'] ?? null );
				if ( is_wp_error( $result ) ) {
					wp_send_json_error();
				}
			} else {
				$widget['callback'] = $action['callback'];
				$current = isset( $_POST['current'] ) ? sanitize_text_field( wp_unslash( $_POST['current'] ) ) : '';
			}
		}

		ob_start();
		$result = self::render( $widget, $current );
		$html = ob_get_clean();
		if ( is_wp_error( $result ) ) {
			wp_send_json_error( wp_strip_all_tags( $result->get_error_message() ) );
		}
		if ( '' === $html ) {
			wp_send_json_error();
		}
		wp_send_json_success( $html );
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
	 * Combine blog posts and app memories matching today's month and day.
	 *
	 * @param array $apps Current user's launcher apps.
	 */
	private static function years_ago_today( $apps ) {
		$now = current_datetime();
		$events = array();
		$posts = get_posts(
			array(
				'post_type'      => 'post',
				'post_status'    => 'publish',
				'has_password'   => false,
				'posts_per_page' => 3,
				'orderby'        => 'date',
				'order'          => 'DESC',
				'date_query'     => array(
					array(
						'month' => (int) $now->format( 'm' ),
						'day'   => (int) $now->format( 'd' ),
					),
					array( 'before' => $now->format( 'Y-01-01' ) ),
				),
			)
		);
		foreach ( $posts as $post ) {
			if ( post_password_required( $post ) || ! current_user_can( 'read_post', $post->ID ) ) {
				continue;
			}
			$events[] = array(
				'when'   => substr( $post->post_date, 0, 10 ),
				'title'  => get_the_title( $post ),
				'url'    => get_permalink( $post ),
				'source' => __( 'Blog', 'my-apps' ),
			);
		}
		foreach ( $apps as $slug => $app ) {
			if ( ! empty( $app['hide'] ) || ! has_filter( "my_apps_years_ago_today_{$slug}" ) ) {
				continue;
			}
			try {
				/**
				 * Supply memories the current user can read on this date in past years.
				 *
				 * @param array              $memories Entries with title, url and when (Y-m-d).
				 * @param \DateTimeImmutable $now      Current site time.
				 */
				$memories = apply_filters( "my_apps_years_ago_today_{$slug}", array(), $now );
			} catch ( \Throwable $error ) {
				continue;
			}
			foreach ( (array) $memories as $memory ) {
				if ( is_array( $memory ) ) {
					$memory['source'] = $app['name'];
					$events[] = $memory;
				}
			}
		}
		$items = array();
		foreach ( $events as $event ) {
			$when = $event['when'] ?? null;
			if ( ! is_string( $when ) || ! preg_match( '/^\d{4}-\d{2}-\d{2}$/D', $when )
				|| substr( $when, 5 ) !== $now->format( 'm-d' ) || $when >= $now->format( 'Y-01-01' )
				|| ! is_string( $event['title'] ?? null ) || '' === trim( $event['title'] )
				|| ! is_string( $event['url'] ?? null ) || ! esc_url( $event['url'] ) ) {
				continue;
			}
			$date = \DateTimeImmutable::createFromFormat( '!Y-m-d', $when, $now->getTimezone() );
			if ( ! $date || $date->format( 'Y-m-d' ) !== $when ) {
				continue;
			}
			$years = (int) $now->format( 'Y' ) - (int) $date->format( 'Y' );
			$items[] = array(
				'title' => $event['title'],
				'url'   => $event['url'],
				'sort'  => $when,
				/* translators: %d: Number of years. */
				'meta'  => sprintf( _n( '%d year ago', '%d years ago', $years, 'my-apps' ), $years ) . ' · ' . $event['source'],
			);
		}
		return array(
			'items' => wp_list_sort( $items, 'sort', 'DESC' ),
			'empty' => __( 'No memories for today.', 'my-apps' ),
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
		if ( ! function_exists( 'wp_register_ability' ) ) {
			return;
		}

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
								'type'       => array( 'type' => 'string' ),
								'name'       => array( 'type' => 'string' ),
								'app'        => array( 'type' => 'string' ),
								'enabled'    => array( 'type' => 'boolean' ),
								'show_icon'  => array( 'type' => 'boolean' ),
								'position'   => array( 'type' => 'integer' ),
								'color'      => array( 'type' => 'string' ),
								'background' => array( 'type' => 'string' ),
								'settings'   => array( 'type' => 'object' ),
								'fields'     => array( 'type' => 'object' ),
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
						'id'        => array( 'type' => 'string' ),
						'enabled'   => array( 'type' => 'boolean' ),
						'show_icon' => array( 'type' => 'boolean' ),
						'settings'  => array(
							'type'                 => 'object',
							'description'          => __( 'Widget field names and option keys from get-widgets.', 'my-apps' ),
							'additionalProperties' => array( 'type' => 'string' ),
						),
						'position'  => array(
							'type'    => 'integer',
							'minimum' => 1,
						),
						'color'     => array(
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
				'type'       => $widget['type'] ?? $id,
				'name'       => $widget['name'],
				'app'        => $widget['app'],
				'enabled'    => isset( $positions[ $id ] ),
				'show_icon'  => ! get_user_option( 'my_apps_widget_hide_icon_' . $id ),
				'position'   => isset( $positions[ $id ] ) ? $positions[ $id ] + 1 : 0,
				'color'      => (string) get_user_option( 'my_apps_widget_color_' . $id ),
				'background' => $widget['icon_background'],
				'fields'     => (object) ( $widget['settings'] ?? array() ),
				'settings'   => (object) self::settings( $widget ),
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
		if ( isset( $input['settings'] ) ) {
			$settings = self::settings( $widgets[ $id ] );
			foreach ( $input['settings'] as $key => $value ) {
				if ( ! is_string( $value ) || ! isset( $widgets[ $id ]['settings'][ $key ]['options'][ $value ] ) ) {
					return new \WP_Error( 'invalid_widget_setting', __( 'Choose a valid widget setting.', 'my-apps' ) );
				}
				$settings[ $key ] = $value;
			}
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
		if ( isset( $input['show_icon'] ) ) {
			$key = 'my_apps_widget_hide_icon_' . $id;
			if ( $input['show_icon'] ) {
				delete_user_option( get_current_user_id(), $key );
			} else {
				update_user_option( get_current_user_id(), $key, 1 );
			}
			if ( (bool) get_user_option( $key ) === $input['show_icon'] ) {
				return new \WP_Error( 'widget_icon_failed', __( 'Could not save your widget icon preference.', 'my-apps' ) );
			}
		}
		if ( isset( $settings ) && self::settings( $widgets[ $id ] ) !== $settings
			&& ! update_user_option( get_current_user_id(), 'my_apps_widget_settings_' . $id, $settings ) ) {
			return new \WP_Error( 'widget_settings_failed', __( 'Could not save your widget settings.', 'my-apps' ) );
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
	 * Render an enabled widget. Empty cards remain removable in Edit mode.
	 *
	 * @param array  $widget  Validated definition.
	 * @param string $current Untrusted current item ID for refresh callbacks.
	 */
	public static function render( $widget, $current = '' ) {
		$settings = self::settings( $widget );
		$actions = $widget['actions'] ?? array();
		// Only the returned fields belong in the card, even if an app prints markup.
		ob_start();
		try {
			$data = call_user_func( $widget['callback'], $settings, $current );
		} catch ( \Throwable $error ) {
			return;
		} finally {
			ob_end_clean();
		}
		if ( is_wp_error( $data ) ) {
			return $data;
		}
		if ( array() === $data ) {
			$widget['layout'] = 'list';
			$data['empty'] = __( 'Nothing to show yet.', 'my-apps' );
		}
		if ( ! is_array( $data ) ) {
			return;
		}

		$current = is_scalar( $data['current'] ?? null ) ? (string) $data['current'] : '';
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
		foreach ( array( 'title', 'subtitle', 'url', 'image', 'text', 'question', 'answer', 'empty' ) as $field ) {
			$data[ $field ] = is_string( $data[ $field ] ?? null ) ? trim( $data[ $field ] ) : '';
		}
		if ( 'list' === $widget['layout'] ? ( ! $items && '' === $data['empty'] ) : ( '' === $data['title'] || ! esc_url( $data['url'] ) ) ) {
			return;
		}
		$show_icon = ! get_user_option( 'my_apps_widget_hide_icon_' . $widget['id'] );
		$app = $widget['icon'];
		include __DIR__ . '/templates/widget.php';
	}
}
