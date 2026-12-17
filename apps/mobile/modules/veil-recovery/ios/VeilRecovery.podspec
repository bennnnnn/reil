Pod::Spec.new do |s|
  s.name = 'VeilRecovery'
  s.version = '0.1.0'
  s.summary = 'Local synthetic media recovery checks for Veil.'
  s.homepage = 'https://github.com/bennnnnn/reil'
  s.author = 'Veil'
  s.source = { :git => 'https://github.com/bennnnnn/reil.git', :tag => s.version.to_s }
  s.license = { :type => 'Proprietary' }
  s.platform = :ios, '16.4'
  s.source_files = '*.swift'
  s.resources = 'Fixtures.bundle'
  s.dependency 'ExpoModulesCore'
  s.static_framework = true
end
