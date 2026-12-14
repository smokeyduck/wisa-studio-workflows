#include "ProviderSettingsSource.h"

ProviderSettingsSource::ProviderSettingsSource(QObject* parent) : QObject(parent) {}

ProviderSettingsSource::~ProviderSettingsSource() = default;

QString ProviderSettingsSource::unavailableMessage() const {
    return defaultUnavailableMessage();
}

QString ProviderSettingsSource::defaultUnavailableMessage() {
    return QStringLiteral("Connect to a Wisa server or open a local datastore to edit providers.");
}
