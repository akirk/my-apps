# Registering home screen widgets

An app can register multiple widgets with `my_apps_widgets`. Use a unique lowercase ID and the same app slug as in `my_apps_plugins`. For image icons without a declared background, the widget can supply an optional `icon_background` color or gradient. Check access during registration and only return content the current user can read.

    add_filter( 'my_apps_widgets', function ( $widgets ) {
        if ( current_user_can( 'read' ) ) {
            $widgets['reading-list-recent'] = array(
                'app'      => 'reading-list',
                'name'     => __( 'Recently saved', 'reading-list' ),
                'layout'   => 'list',
                'callback' => 'reading_list_recent_widget',
            );
        }
        return $widgets;
    } );

    function reading_list_recent_widget() {
        $items = array();
        foreach ( reading_list_for_user( get_current_user_id(), 3 ) as $entry ) {
            $items[] = array( 'title' => $entry->title, 'url' => $entry->url );
        }
        return array( 'items' => $items );
    }

My Apps calls the callback when the user enables the widget and on subsequent launcher loads. Return an empty array to display a placeholder when there is nothing to show. The renderer escapes plain text and URLs and supports three layouts.

- `feature` takes a `title` and `url`, with optional `text`, `image` URL and linked `items`.
- `list` shows up to three `items`, each with a `title` and `url`.
- `conversation` takes a `title`, `url`, `question` and `answer` for a conversation preview.

## Widget settings and actions

Add optional `settings` and `actions` to a widget definition. My Apps saves each user’s choices separately for every copy on this site and passes them to the widget callback as an associative array. Each setting is a select field with a label, option keys and a default. Removed choices fall back to the default.

    $widgets['reading-list-recent']['settings'] = array(
        'scope' => array(
            'label'   => 'Show',
            'default' => 'unread',
            'options' => array( 'unread' => 'Unread', 'all' => 'All articles' ),
        ),
    );
    $widgets['reading-list-recent']['actions'] = array(
        'another' => array(
            'label'    => 'Another article',
            'icon'     => 'dashicons-randomize',
            'callback' => 'reading_list_another_article',
        ),
        'add' => array(
            'label' => 'Add article',
            'icon'  => 'dashicons-plus-alt2',
            'url'   => home_url( '/reading-list/new' ),
        ),
    );

Actions appear as icons beside the heading. The label supplies the tooltip and accessible name. Choose one target per action.

- A `url` opens an app page.
- A `callback` receives the saved settings and the previous card’s optional `current` value as a string. Treat it as untrusted input. Return fresh widget data including a new `current` identifier, or a `WP_Error` with a user-facing message to keep the current card.
- An `ability` names a registered WordPress ability. The app supplies any `input` in the server-side definition. My Apps executes the ability as the current user, then calls the regular widget callback.

Actions and setting changes refresh only the widget body over AJAX. Check permissions in callbacks. For an empty result, interactive widgets retain their controls and show a placeholder.

## Contributing to Upcoming

**Upcoming** appears first in the picker and when first enabled. You can move it like any other card. It combines the next three entries from visible apps. Register a filter named `my_apps_upcoming_{app-slug}` using your launcher slug. An app can contribute without registering its own widget. My Apps calls the filter only when Upcoming is enabled.

    add_filter( 'my_apps_upcoming_reading-list', function ( $events, $now ) {
        foreach ( reading_list_due_for_user( get_current_user_id(), $now ) as $entry ) {
            $events[] = array(
                'when'  => $entry->due_timestamp,
                'title' => $entry->title,
                'url'   => $entry->url,
            );
        }
        return $events;
    }, 10, 2 );

The second argument is a `DateTimeImmutable` in the site timezone. Use an integer Unix timestamp for a specific time or a `Y-m-d` string for an all-day event. Return only items the current user can read. My Apps skips past events, keeps all-day items through the end of the day, and displays the source app next to each date.

## Contributing to Years ago today

**Years ago today** combines published blog posts with memories from visible apps, showing up to three entries, most recent year first. Enable it in the widget picker. It works independently of the Years Ago Today plugin.

Register `my_apps_years_ago_today_{app-slug}` using your launcher slug. The callback runs only when the widget is loaded, and receives a `DateTimeImmutable` in the site timezone. Return only memories the current user can read.

    add_filter( 'my_apps_years_ago_today_reading-list', function ( $memories, $now ) {
        foreach ( reading_list_anniversaries_for_user( get_current_user_id(), $now ) as $entry ) {
            $memories[] = array(
                'when'  => $entry->read_date,
                'title' => $entry->title,
                'url'   => $entry->url,
            );
        }
        return $memories;
    }, 10, 2 );

Use the original `Y-m-d` date in `when`. My Apps validates the date, requires today's month and day in a previous year, and adds “X years ago” and the source app name. February 29 matches only February 29. Provider failures are isolated from other apps. Travel App contributes itinerary locations, including days within lodging stays and transport arrival locations; repeated locations within the same trip and date are combined.
